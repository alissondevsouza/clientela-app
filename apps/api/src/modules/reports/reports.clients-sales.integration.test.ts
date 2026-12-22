import {
  clientsReportQuerySchema,
  clientsReportSortValues,
  reportOrderValues,
  type SaleStatus,
  salesReportQuerySchema,
  salesReportSortValues,
} from "@clientela/shared";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  createClient,
  createConsultant,
  createSale,
  type SaleFactoryItem,
} from "../../../test/factories";
import {
  type PgTestContext,
  startPgContainer,
} from "../../../test/helpers/pg-container";
import { clients } from "../../db/schema";
import { createReportsRepository } from "./reports.repository";
import { createReportsService } from "./reports.service";

const CONTAINER_STARTUP_TIMEOUT_MS = 120_000;
const NOW = new Date("2026-12-22T15:00:00.000Z");
const PERIOD = { from: "2026-11-01", to: "2026-11-30" };
const OUT_OF_PERIOD = "2026-10-10T15:00:00.000Z";

// Meio-dia local do dia pedido de novembro/2026.
const day = (dayOfMonth: number): string =>
  `2026-11-${String(dayOfMonth).padStart(2, "0")}T15:00:00.000Z`;

type SellOptions = {
  clientId?: string | null;
  clientName?: string;
  soldAt?: string;
  status?: SaleStatus;
  total?: number;
  cost?: number;
  items?: SaleFactoryItem[];
  owner?: string;
};

describe("Relatórios de Clientes e Vendas (crm-reports, RF-15..RF-26)", () => {
  let ctx: PgTestContext;
  let consultantId: string;

  beforeAll(async () => {
    ctx = await startPgContainer();
  }, CONTAINER_STARTUP_TIMEOUT_MS);

  afterEach(async () => {
    await ctx.truncateAll();
    consultantId = "";
  });

  afterAll(async () => {
    await ctx?.stop();
  });

  const consultant = async (): Promise<string> => {
    consultantId ||= (await createConsultant(ctx.db)).id;
    return consultantId;
  };

  const client = async (name: string, owner?: string): Promise<string> =>
    (await createClient(ctx.db, owner ?? (await consultant()), { name })).id;

  const sell = async ({
    clientId = null,
    clientName,
    soldAt = day(10),
    status = "open",
    total = 1_000,
    cost = 600,
    items = [
      {
        productName: "Item",
        qty: 1,
        unitPriceCents: total,
        costCents: cost,
      },
    ],
    owner,
  }: SellOptions = {}): Promise<string> => {
    const totalCents = items.reduce(
      (sum, entry) => sum + entry.qty * entry.unitPriceCents,
      0,
    );
    const at = new Date(soldAt);
    const sale = await createSale(ctx.db, owner ?? (await consultant()), {
      status,
      soldAt: at,
      delivered: status === "completed",
      clientId,
      ...(clientName === undefined ? {} : { clientName }),
      items,
      receivables:
        totalCents === 0
          ? []
          : [
              {
                amountCents: totalCents,
                dueKind: "unknown",
                paidAt: status === "completed" ? at : null,
              },
            ],
    });
    return sale.id;
  };

  const service = () =>
    createReportsService({
      repository: createReportsRepository(ctx.db),
      clock: () => NOW,
    });

  const clientsReport = async (query: Record<string, string> = {}) =>
    service().getClientsReport(
      await consultant(),
      clientsReportQuerySchema.parse({ ...PERIOD, ...query }),
    );

  const salesReport = async (query: Record<string, string> = {}) =>
    service().getSalesReport(
      await consultant(),
      salesReportQuerySchema.parse({ ...PERIOD, ...query }),
    );

  const clientNames = async (query: Record<string, string> = {}) =>
    (await clientsReport(query)).data.map((row) => row.name);

  const saleClientNames = async (query: Record<string, string> = {}) =>
    (await salesReport(query)).data.map((row) => row.clientName);

  describe("Clientes", () => {
    it("soma só as vendas do período, com ticket truncado e nome atual", async () => {
      const ana = await client("Ana Atual");
      const snapshot = { clientId: ana, clientName: "Nome Antigo" };
      await sell({ ...snapshot, soldAt: day(5), total: 1_000 });
      await sell({ ...snapshot, soldAt: day(20), total: 2_000 });
      await sell({
        ...snapshot,
        soldAt: day(12),
        total: 2_000,
        status: "completed",
      });
      await sell({ ...snapshot, soldAt: OUT_OF_PERIOD, total: 9_000 });
      await sell({ ...snapshot, soldAt: day(25), status: "canceled" });
      await sell({ total: 700 });

      const result = await clientsReport();

      expect(result.data).toEqual([
        {
          clientId: ana,
          name: "Ana Atual",
          salesCount: 3,
          soldCents: 5_000,
          avgTicketCents: 1_666,
          lastSoldAt: day(20),
        },
      ]);
      expect(result.summary).toEqual({
        clientsCount: 1,
        salesCount: 3,
        soldCents: 5_000,
        avgTicketCents: 1_666,
        unlinked: { salesCount: 1, soldCents: 700 },
      });
      expect(result.total).toBe(1);
    });

    it.each([
      ["soldCents", ["Bravo", "Charlie", "Alfa", "Delta"]],
      ["salesCount", ["Delta", "Alfa", "Bravo", "Charlie"]],
      ["avgTicketCents", ["Charlie", "Bravo", "Alfa", "Delta"]],
      ["lastSoldAt", ["Charlie", "Delta", "Alfa", "Bravo"]],
      ["name", ["Delta", "Charlie", "Bravo", "Alfa"]],
    ])("ordena por %s nos dois sentidos", async (sort, descending) => {
      const scenario: [string, number, number[]][] = [
        ["Alfa", 1_000, [5, 6, 7]],
        ["Bravo", 2_500, [1, 2]],
        ["Charlie", 4_000, [20]],
        ["Delta", 500, [7, 8, 9, 10]],
      ];
      for (const [name, total, days] of scenario) {
        const clientId = await client(name);
        for (const dayOfMonth of days) {
          await sell({ clientId, total, soldAt: day(dayOfMonth) });
        }
      }

      expect(await clientNames({ sort, order: "desc" })).toEqual(descending);
      expect(await clientNames({ sort, order: "asc" })).toEqual(
        descending.toReversed(),
      );
    });

    it("desempata por total, compras e nome, nos dois sentidos da coluna pedida", async () => {
      // Todas com a última compra no mesmo instante.
      const scenario: [string, number[]][] = [
        ["Delta", [2_000]],
        ["Charlie", [1_000, 1_000]],
        ["Bravo", [3_000]],
        ["Alfa", [2_000]],
      ];
      for (const [name, totals] of scenario) {
        const clientId = await client(name);
        for (const total of totals) {
          await sell({ clientId, total });
        }
      }

      for (const order of reportOrderValues) {
        expect(await clientNames({ sort: "lastSoldAt", order })).toEqual([
          "Bravo",
          "Charlie",
          "Alfa",
          "Delta",
        ]);
      }
    });

    it("percorre as páginas com empates sem repetir nem omitir linha", async () => {
      const ids: string[] = [];
      for (let index = 0; index < 7; index += 1) {
        const clientId = await client("Maria");
        ids.push(clientId);
        await sell({ clientId });
      }

      for (const sort of clientsReportSortValues) {
        for (const order of reportOrderValues) {
          const seen: string[] = [];
          for (let page = 1; page <= 4; page += 1) {
            const result = await clientsReport({
              sort,
              order,
              page: String(page),
              perPage: "2",
            });
            expect(result.data.length).toBeLessThanOrEqual(2);
            expect(result.total).toBe(ids.length);
            expect(result.summary.salesCount).toBe(ids.length);
            seen.push(...result.data.map((row) => row.clientId));
          }
          expect(seen.toSorted()).toEqual(ids.toSorted());
        }
      }
    });

    it.each([
      ["100%", ["Ana 100% Fiel"]],
      ["_", ["Bia_A"]],
      ["\\", ["Cida\\Lima"]],
      ["bIa_a", ["Bia_A"]],
      ["inexistente", []],
    ])("busca %s como texto literal no nome atual", async (search, names) => {
      for (const name of [
        "Ana 100% Fiel",
        "Ana 1000 Fiel",
        "Bia_A",
        "BiaXA",
        "Cida\\Lima",
      ]) {
        await sell({ clientId: await client(name), clientName: "Snapshot" });
      }

      expect(await clientNames({ search, sort: "name", order: "asc" })).toEqual(
        names,
      );
    });

    it("totaliza o conjunto buscado, sem mudar as vendas sem cliente", async () => {
      await sell({ clientId: await client("Ana Lima"), total: 1_000 });
      await sell({ clientId: await client("Ana Souza"), total: 2_001 });
      await sell({ clientId: await client("Bia"), total: 9_000 });
      await sell({ total: 700 });
      await sell({ total: 300, clientName: "Ana Avulsa" });

      const result = await clientsReport({
        search: "ana",
        perPage: "1",
        page: "2",
      });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(2);
      expect(result.summary).toEqual({
        clientsCount: 2,
        salesCount: 2,
        soldCents: 3_001,
        avgTicketCents: 1_500,
        unlinked: { salesCount: 2, soldCents: 1_000 },
      });
    });

    it("trata a venda de cliente excluída como venda sem cliente", async () => {
      const clientId = await client("Excluida");
      await sell({ clientId, total: 800 });
      await ctx.db.delete(clients).where(eq(clients.id, clientId));

      expect(await clientsReport()).toMatchObject({
        data: [],
        total: 0,
        summary: {
          avgTicketCents: null,
          unlinked: { salesCount: 1, soldCents: 800 },
        },
      });
    });
  });

  describe("Vendas", () => {
    it("lista abertas e concluídas com itens e lucro agregados", async () => {
      const ana = await client("Nome Atual");
      const open = await sell({
        clientId: ana,
        clientName: "Ana Gravada",
        soldAt: day(12),
        items: [
          {
            productName: "Batom",
            qty: 2,
            unitPriceCents: 1_000,
            costCents: 600,
          },
          {
            productName: "Gloss",
            qty: 3,
            unitPriceCents: 500,
            costCents: 900,
          },
        ],
      });
      const completed = await sell({
        clientName: "Avulsa",
        soldAt: day(11),
        status: "completed",
      });
      const empty = await sell({
        clientName: "Sem Itens",
        soldAt: day(10),
        items: [],
      });
      await sell({ status: "canceled" });

      const result = await salesReport();

      expect(result.data).toEqual([
        {
          saleId: open,
          soldAt: day(12),
          clientId: ana,
          clientName: "Ana Gravada",
          itemsQty: 5,
          totalCents: 3_500,
          profitCents: -400,
          status: "open",
        },
        {
          saleId: completed,
          soldAt: day(11),
          clientId: null,
          clientName: "Avulsa",
          itemsQty: 1,
          totalCents: 1_000,
          profitCents: 400,
          status: "completed",
        },
        {
          saleId: empty,
          soldAt: day(10),
          clientId: null,
          clientName: "Sem Itens",
          itemsQty: 0,
          totalCents: 0,
          profitCents: 0,
          status: "open",
        },
      ]);
      expect(result.total).toBe(3);
      expect(result.summary).toEqual({
        salesCount: 3,
        soldCents: 4_500,
        profitCents: 0,
        avgTicketCents: 1_500,
        marginBps: 0,
      });
    });

    it("trunca o ticket médio, arredonda a margem e ignora a paginação nos totais", async () => {
      await sell({ total: 1_000, cost: 500 });
      await sell({ total: 1_000, cost: 500 });
      await sell({ total: 1_000, cost: 0 });
      await sell({ total: 2, cost: 2 });

      const result = await salesReport({ perPage: "1", page: "2" });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(4);
      // 3002 / 4 = 750,5; 2000 / 3002 = 66,62%.
      expect(result.summary).toEqual({
        salesCount: 4,
        soldCents: 3_002,
        profitCents: 2_000,
        avgTicketCents: 750,
        marginBps: 6_662,
      });
    });

    it("devolve margem nula quando o vendido é zero", async () => {
      await sell({ items: [] });

      expect((await salesReport()).summary).toEqual({
        salesCount: 1,
        soldCents: 0,
        profitCents: 0,
        avgTicketCents: 0,
        marginBps: null,
      });
    });

    it.each([
      ["soldAt", ["Delta", "Charlie", "Bravo", "Alfa"]],
      ["totalCents", ["Bravo", "Delta", "Alfa", "Charlie"]],
      ["profitCents", ["Charlie", "Alfa", "Delta", "Bravo"]],
      ["clientName", ["Delta", "Charlie", "Bravo", "Alfa"]],
    ])("ordena por %s nos dois sentidos", async (sort, descending) => {
      const scenario: [string, number, number, number][] = [
        ["Alfa", 1, 2_000, 1_200],
        ["Bravo", 2, 4_000, 4_500],
        ["Charlie", 3, 1_000, 0],
        ["Delta", 4, 3_000, 2_600],
      ];
      for (const [clientName, dayOfMonth, total, cost] of scenario) {
        await sell({ clientName, soldAt: day(dayOfMonth), total, cost });
      }

      expect(await saleClientNames({ sort, order: "desc" })).toEqual(
        descending,
      );
      expect(await saleClientNames({ sort, order: "asc" })).toEqual(
        descending.toReversed(),
      );
    });

    it("desempata pela venda mais recente nos dois sentidos da coluna pedida", async () => {
      await sell({ clientName: "Antiga", soldAt: day(1) });
      await sell({ clientName: "Nova", soldAt: day(20) });

      for (const order of reportOrderValues) {
        expect(await saleClientNames({ sort: "totalCents", order })).toEqual([
          "Nova",
          "Antiga",
        ]);
      }
    });

    it("percorre as páginas com empates sem repetir nem omitir linha", async () => {
      const ids: string[] = [];
      for (let index = 0; index < 7; index += 1) {
        ids.push(await sell({ clientName: "Maria" }));
      }

      for (const sort of salesReportSortValues) {
        for (const order of reportOrderValues) {
          const seen: string[] = [];
          for (let page = 1; page <= 4; page += 1) {
            const result = await salesReport({
              sort,
              order,
              page: String(page),
              perPage: "2",
            });
            expect(result.total).toBe(ids.length);
            seen.push(...result.data.map((row) => row.saleId));
          }
          expect(seen.toSorted()).toEqual(ids.toSorted());
        }
      }
    });

    it.each([
      ["100%", ["Ana 100% Fiel"]],
      ["_", ["Bia_A"]],
      ["\\", ["Cida\\Lima"]],
      ["bIa_a", ["Bia_A"]],
    ])("busca %s como texto literal no snapshot", async (search, names) => {
      for (const clientName of [
        "Ana 100% Fiel",
        "Ana 1000 Fiel",
        "Bia_A",
        "BiaXA",
        "Cida\\Lima",
      ]) {
        await sell({ clientName });
      }

      expect(await saleClientNames({ search })).toEqual(names);
    });

    it("busca pelo nome gravado na venda, não pelo nome atual, e totaliza o filtro", async () => {
      const clientId = await client("Nome Novo");
      await sell({ clientId, clientName: "Nome Velho", total: 1_200 });
      await sell({ clientName: "Outra", total: 5_000 });

      expect((await salesReport({ search: "novo" })).total).toBe(0);
      expect((await salesReport({ search: "velho" })).summary).toEqual({
        salesCount: 1,
        soldCents: 1_200,
        profitCents: 600,
        avgTicketCents: 1_200,
        marginBps: 5_000,
      });
    });
  });

  it("recorta o período por dia local nos dois relatórios", async () => {
    const clientId = await client("Borda");
    // 31/10 23:50, 01/11 00:10, 30/11 23:30 e 01/12 00:10 (locais).
    const instants = [
      "2026-11-01T02:50:00.000Z",
      "2026-11-01T03:10:00.000Z",
      "2026-12-01T02:30:00.000Z",
      "2026-12-01T03:10:00.000Z",
    ];
    for (const soldAt of instants) {
      await sell({ clientId, soldAt });
    }

    expect((await salesReport()).data.map((row) => row.soldAt)).toEqual([
      instants[2],
      instants[1],
    ]);
    expect((await clientsReport()).data).toMatchObject([
      { salesCount: 2, lastSoldAt: instants[2] },
    ]);
  });

  it("não inclui dado de outra consultora nas linhas nem nos totais", async () => {
    const other = (await createConsultant(ctx.db)).id;
    await sell({ clientId: await client("Minha"), clientName: "Minha" });
    await sell({
      clientId: await client("Alheia", other),
      clientName: "Alheia",
      owner: other,
    });
    await sell({ owner: other });

    const customers = await clientsReport();
    const list = await salesReport();

    expect(customers.data.map((row) => row.name)).toEqual(["Minha"]);
    expect(customers.summary).toMatchObject({
      clientsCount: 1,
      soldCents: 1_000,
      unlinked: { salesCount: 0, soldCents: 0 },
    });
    expect(list.data.map((row) => row.clientName)).toEqual(["Minha"]);
    expect(list.summary).toMatchObject({ salesCount: 1, soldCents: 1_000 });
  });
});

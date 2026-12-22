import {
  periodBoundsUtc,
  productsReportQuerySchema,
  productsReportSortValues,
  reportOrderValues,
  type SaleStatus,
} from "@clientela/shared";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  createConsultant,
  createProduct,
  createSale,
  type SaleFactoryItem,
} from "../../../test/factories";
import {
  type PgTestContext,
  startPgContainer,
} from "../../../test/helpers/pg-container";
import { products } from "../../db/schema";
import { topProducts } from "../dashboard/dashboard-performance.repository";
import { createReportsRepository } from "./reports.repository";
import { createReportsService } from "./reports.service";

const CONTAINER_STARTUP_TIMEOUT_MS = 120_000;
const NOW = new Date("2026-12-22T15:00:00.000Z");
const PERIOD = { from: "2026-11-01", to: "2026-11-30" };
const IN_PERIOD = "2026-11-10T15:00:00.000Z";
const OUT_OF_PERIOD = "2026-10-10T15:00:00.000Z";

type SellOptions = { soldAt?: string; status?: SaleStatus };

type ItemSpec = {
  name: string;
  productId?: string | null;
  qty?: number;
  price?: number;
  cost?: number;
};

const item = ({
  name,
  productId = null,
  qty = 1,
  price = 1_000,
  cost = 600,
}: ItemSpec): SaleFactoryItem => ({
  productId,
  productName: name,
  qty,
  unitPriceCents: price,
  costCents: cost,
});

describe("Relatório de Produtos (crm-reports, RF-05..RF-14)", () => {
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

  const sell = async (
    items: SaleFactoryItem[],
    { soldAt = IN_PERIOD, status = "open" }: SellOptions = {},
    owner?: string,
  ): Promise<void> => {
    const at = new Date(soldAt);
    const total = items.reduce(
      (sum, entry) => sum + entry.qty * entry.unitPriceCents,
      0,
    );
    await createSale(ctx.db, owner ?? (await consultant()), {
      status,
      soldAt: at,
      items,
      receivables:
        total === 0 ? [] : [{ amountCents: total, dueKind: "unknown" }],
    });
  };

  const report = async (query: Record<string, string> = {}) => {
    const service = createReportsService({
      repository: createReportsRepository(ctx.db),
      clock: () => NOW,
    });
    return service.getProductsReport(
      await consultant(),
      productsReportQuerySchema.parse({ ...PERIOD, ...query }),
    );
  };

  const names = async (query: Record<string, string> = {}) =>
    (await report(query)).data.map((row) => row.name);

  it("devolve somas zeradas e margem nula sem linhas", async () => {
    expect(await report()).toMatchObject({
      summary: {
        productsCount: 0,
        qty: 0,
        soldCents: 0,
        profitCents: 0,
        marginBps: null,
      },
      data: [],
      total: 0,
    });
  });

  it("recorta o período por dia local com o banco em UTC", async () => {
    const [setting] = await ctx.sql<{ TimeZone: string }[]>`SHOW timezone`;
    expect(setting?.TimeZone).toMatch(/UTC/);

    // 31/10 23:50 local.
    await sell([item({ name: "Antes" })], {
      soldAt: "2026-11-01T02:50:00.000Z",
    });
    // 01/11 00:10 local.
    await sell([item({ name: "Primeiro dia" })], {
      soldAt: "2026-11-01T03:10:00.000Z",
    });
    // 30/11 23:30 local.
    await sell([item({ name: "Ultimo dia" })], {
      soldAt: "2026-12-01T02:30:00.000Z",
    });
    // 01/12 00:10 local.
    await sell([item({ name: "Depois" })], {
      soldAt: "2026-12-01T03:10:00.000Z",
    });

    expect(await names({ sort: "name", order: "asc" })).toEqual([
      "Primeiro dia",
      "Ultimo dia",
    ]);
  });

  it("soma o produto renomeado em uma linha com o nome atual e ignora cancelada", async () => {
    const product = await createProduct(ctx.db, await consultant(), {
      name: "Batom Novo",
    });
    const line = (name: string, qty: number) =>
      item({ name, productId: product.id, qty });
    await sell([line("Batom Antigo", 2)]);
    await sell([line("Batom Novo", 3)], { status: "open" });
    await sell([line("Batom Novo", 50)], { status: "canceled" });

    const result = await report();

    expect(result.data).toEqual([
      {
        productId: product.id,
        name: "Batom Novo",
        qty: 5,
        soldCents: 5_000,
        profitCents: 2_000,
        marginBps: 4_000,
      },
    ]);
    expect(result.total).toBe(1);
  });

  it("mostra o produto excluído com productId nulo e o nome do snapshot", async () => {
    const product = await createProduct(ctx.db, await consultant(), {
      name: "Nome Atual",
    });
    await sell([item({ name: "Nome Gravado", productId: product.id })]);
    await ctx.db.delete(products).where(eq(products.id, product.id));

    expect((await report()).data).toMatchObject([
      { productId: null, name: "Nome Gravado", qty: 1 },
    ]);
  });

  it("calcula lucro e margem negativos, margem nula e o arredondamento", async () => {
    await sell([item({ name: "Prejuizo", price: 1_000, cost: 1_500 })]);
    await sell([item({ name: "Brinde", price: 0, cost: 500 })]);
    await sell([item({ name: "Um terco", price: 3_000, cost: 2_000 })]);
    await sell([item({ name: "Dois tercos", price: 3_000, cost: 1_000 })]);
    await sell([item({ name: "Meio positivo", price: 20_000, cost: 19_999 })]);
    await sell([item({ name: "Meio negativo", price: 20_000, cost: 20_001 })]);

    const rows = new Map(
      (await report()).data.map((row) => [
        row.name,
        [row.profitCents, row.marginBps],
      ]),
    );

    expect(Object.fromEntries(rows)).toEqual({
      Prejuizo: [-500, -5_000],
      Brinde: [-500, null],
      "Um terco": [1_000, 3_333],
      "Dois tercos": [2_000, 6_667],
      "Meio positivo": [1, 1],
      "Meio negativo": [-1, -1],
    });
  });

  it.each([
    ["qty", "desc", ["Echo", "Alfa", "Bravo", "Charlie", "Delta"]],
    ["qty", "asc", ["Delta", "Charlie", "Bravo", "Alfa", "Echo"]],
    ["soldCents", "desc", ["Bravo", "Charlie", "Alfa", "Delta", "Echo"]],
    ["soldCents", "asc", ["Echo", "Delta", "Alfa", "Charlie", "Bravo"]],
    ["profitCents", "desc", ["Charlie", "Bravo", "Alfa", "Echo", "Delta"]],
    ["profitCents", "asc", ["Delta", "Echo", "Alfa", "Bravo", "Charlie"]],
    ["marginBps", "desc", ["Charlie", "Bravo", "Alfa", "Delta", "Echo"]],
    ["marginBps", "asc", ["Delta", "Alfa", "Bravo", "Charlie", "Echo"]],
    ["name", "asc", ["Alfa", "Bravo", "Charlie", "Delta", "Echo"]],
    ["name", "desc", ["Echo", "Delta", "Charlie", "Bravo", "Alfa"]],
  ])(
    "ordena por %s %s, com margem nula por último",
    async (sort, order, expected) => {
      await sell([
        item({ name: "Alfa", qty: 4, price: 1_000, cost: 900 }),
        item({ name: "Bravo", qty: 3, price: 3_000, cost: 2_500 }),
        item({ name: "Charlie", qty: 2, price: 2_500, cost: 500 }),
        item({ name: "Delta", qty: 1, price: 2_000, cost: 3_000 }),
        // Vendido zero: margem nula.
        item({ name: "Echo", qty: 5, price: 0, cost: 100 }),
      ]);

      expect(await names({ sort, order })).toEqual(expected);
    },
  );

  it("desempata por quantidade, vendido e nome, nos dois sentidos da coluna pedida", async () => {
    // Todos com o mesmo lucro (100 centavos).
    await sell([
      item({ name: "Delta", qty: 1, price: 500, cost: 400 }),
      item({ name: "Charlie", qty: 1, price: 900, cost: 800 }),
      item({ name: "Bravo", qty: 2, price: 500, cost: 450 }),
      item({ name: "Alfa", qty: 1, price: 500, cost: 400 }),
    ]);

    for (const order of reportOrderValues) {
      expect(await names({ sort: "profitCents", order })).toEqual([
        "Bravo",
        "Charlie",
        "Alfa",
        "Delta",
      ]);
    }
  });

  it("percorre as páginas com empates sem repetir nem omitir linha", async () => {
    const owner = await consultant();
    const ids: string[] = [];
    for (let index = 0; index < 7; index += 1) {
      // Nome e números idênticos: só a chave do grupo distingue as linhas.
      const product = await createProduct(ctx.db, owner, { name: "Gloss" });
      ids.push(product.id);
    }
    await sell(ids.map((productId) => item({ name: "Gloss", productId })));

    for (const sort of productsReportSortValues) {
      for (const order of reportOrderValues) {
        const seen: (string | null)[] = [];
        for (let page = 1; page <= 4; page += 1) {
          const result = await report({
            sort,
            order,
            page: String(page),
            perPage: "2",
          });
          expect(result.data.length).toBeLessThanOrEqual(2);
          expect(result.total).toBe(ids.length);
          expect(result.summary.qty).toBe(ids.length);
          seen.push(...result.data.map((row) => row.productId));
        }
        expect(seen.toSorted()).toEqual(ids.toSorted());
      }
    }
  });

  it("no sort default repete a ordem do Mais vendidos do painel", async () => {
    await sell([
      item({ name: "Delta", qty: 2, price: 500 }),
      item({ name: "Charlie", qty: 2, price: 900 }),
      item({ name: "Bravo", qty: 2, price: 500 }),
      item({ name: "Alfa", qty: 2, price: 500 }),
      item({ name: "Echo", qty: 3, price: 100 }),
      item({ name: "Foxtrot", qty: 1, price: 9_000 }),
    ]);
    const limit = 5;

    const dashboard = await topProducts(
      ctx.db,
      await consultant(),
      periodBoundsUtc(PERIOD.from, PERIOD.to),
      limit,
    );

    expect((await names()).slice(0, limit)).toEqual(
      dashboard.map((row) => row.name),
    );
    expect(await names()).toEqual([
      "Echo",
      "Charlie",
      "Alfa",
      "Bravo",
      "Delta",
      "Foxtrot",
    ]);
  });

  it.each([
    ["100%", ["Kit 100% Puro"]],
    ["_", ["Base_A"]],
    ["\\", ["Creme\\Maos"]],
    ["bAsE_a", ["Base_A"]],
    ["puro", ["Kit 100% Puro", "Kit 1000 Puro"]],
  ])(
    "busca %s como texto literal, sem diferenciar caixa",
    async (search, expected) => {
      await sell(
        [
          "Kit 100% Puro",
          "Kit 1000 Puro",
          "Base_A",
          "BaseXA",
          "Creme\\Maos",
        ].map((name) => item({ name })),
      );

      expect(await names({ search, sort: "name", order: "asc" })).toEqual(
        expected,
      );
    },
  );

  it.each(["antigo", "novo"])(
    "busca pelo nome %s traz os totais completos do produto no período",
    async (search) => {
      const product = await createProduct(ctx.db, await consultant(), {
        name: "Batom Novo",
      });
      await sell([
        item({ name: "Batom Antigo", productId: product.id, qty: 2 }),
      ]);
      await sell([item({ name: "Batom Novo", productId: product.id, qty: 3 })]);
      await sell([item({ name: "Outro" })]);

      const result = await report({ search });

      expect(result.data).toMatchObject([
        { name: "Batom Novo", qty: 5, soldCents: 5_000, profitCents: 2_000 },
      ]);
      expect(result.summary).toMatchObject({
        productsCount: 1,
        qty: 5,
        soldCents: 5_000,
        profitCents: 2_000,
      });
    },
  );

  it("não casa nome que só existe fora do período, em cancelada ou de outra consultora", async () => {
    const product = await createProduct(ctx.db, await consultant(), {
      name: "Atual",
    });
    const other = await createConsultant(ctx.db);
    const line = (name: string) => [item({ name, productId: product.id })];
    await sell(line("Atual"));
    await sell(line("Fantasma"), { soldAt: OUT_OF_PERIOD });
    await sell(line("Fantasma"), { status: "canceled" });
    await sell([item({ name: "Fantasma" })], {}, other.id);

    expect((await report({ search: "fantasma" })).total).toBe(0);
  });

  it("não inclui vendas de outra consultora nas linhas nem nos totais", async () => {
    const other = await createConsultant(ctx.db);
    await sell([item({ name: "Meu" })]);
    await sell([item({ name: "Meu", qty: 9 })], {}, other.id);
    await sell([item({ name: "Alheio" })], {}, other.id);

    const result = await report();

    expect(result.data).toMatchObject([{ name: "Meu", qty: 1 }]);
    expect(result.summary).toMatchObject({
      productsCount: 1,
      qty: 1,
      soldCents: 1_000,
    });
  });

  it("totaliza o conjunto filtrado inteiro, independente da página", async () => {
    await sell([
      item({ name: "Kit A", qty: 2, price: 1_000, cost: 400 }),
      item({ name: "Kit B", qty: 1, price: 2_000, cost: 2_500 }),
      item({ name: "Kit C", qty: 3, price: 333, cost: 100 }),
      item({ name: "Fora da busca", qty: 7 }),
    ]);

    const result = await report({ search: "kit", perPage: "1", page: "2" });

    expect(result.data).toHaveLength(1);
    expect(result.total).toBe(3);
    // Vendido 2000 + 2000 + 999; lucro 1200 - 500 + 699; 1399 / 4999.
    expect(result.summary).toEqual({
      productsCount: 3,
      qty: 6,
      soldCents: 4_999,
      profitCents: 1_399,
      marginBps: 2_799,
    });
  });

  it("mantém os totais numa página além do fim", async () => {
    await sell([item({ name: "Unico" })]);

    expect(await report({ page: "3" })).toMatchObject({
      data: [],
      total: 1,
      summary: { qty: 1 },
    });
  });
});

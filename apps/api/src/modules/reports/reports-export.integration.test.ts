import {
  apiErrorSchema,
  appLocalDateIso,
  clientsReportSchema,
  productsReportSchema,
  salesReportSchema,
} from "@clientela/shared";
import { strFromU8, unzipSync } from "fflate";
import readXlsxFile from "read-excel-file/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  createClient,
  createConsultant,
  createConsultantSession,
  createProduct,
  createSale,
} from "../../../test/factories";
import { testPasswordHasher } from "../../../test/factories/consultants";
import {
  type PgTestContext,
  startPgContainer,
} from "../../../test/helpers/pg-container";
import { createApp } from "../../app";
import {
  createRateLimiter,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "../../plugins/rate-limit";
import { createAppointmentsRepository } from "../appointments/appointments.repository";
import { createAppointmentsService } from "../appointments/appointments.service";
import { createAuthRepository } from "../auth/auth.repository";
import {
  LOGIN_RATE_LIMIT_MAX,
  LOGIN_RATE_LIMIT_WINDOW_MS,
} from "../auth/auth.routes";
import { createAuthService, generateSecureToken } from "../auth/auth.service";
import { createClientsRepository } from "../clients/clients.repository";
import { createClientsService } from "../clients/clients.service";
import { createDashboardService } from "../dashboard/dashboard.service";
import { createDashboardPerformanceRepository } from "../dashboard/dashboard-performance.repository";
import { createDashboardTodayRepository } from "../dashboard/dashboard-today.repository";
import { createLeadsRepository } from "../leads/leads.repository";
import { createLeadsService } from "../leads/leads.service";
import { createOrdersRepository } from "../orders/orders.repository";
import { createOrdersService } from "../orders/orders.service";
import { createProductsRepository } from "../products/products.repository";
import { createProductsService } from "../products/products.service";
import { createSalesRepository } from "../sales/sales.repository";
import { createSalesService } from "../sales/sales.service";
import { createReportsRepository } from "./reports.repository";
import { createReportsService } from "./reports.service";

const CONTAINER_STARTUP_TIMEOUT_MS = 120_000;

const HTTP_OK = 200;
const HTTP_UNAUTHORIZED = 401;
const HTTP_UNPROCESSABLE_ENTITY = 422;

const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// 23:30 de 22/12 em São Paulo — já é 23/12 em UTC.
const LATE_NIGHT_SAO_PAULO = new Date("2026-12-23T02:30:00.000Z");

const PERIOD = "from=2026-11-01&to=2026-11-30";
// Mais que uma página do relatório (20).
const ROWS_BEYOND_ONE_PAGE = 25;

type Cell = string | number | boolean | Date | null;

const reais = (cents: number): number => cents / 100;
const ratio = (bps: number | null): number | null =>
  bps === null ? null : bps / 10_000;
const localDay = (instant: string): Date =>
  new Date(`${appLocalDateIso(instant)}T00:00:00.000Z`);

// Cada relatório: caminho, cabeçalhos (RF-09), uma ordenação não default e a
// conversão da linha do JSON nas células esperadas. O WhatsApp não existe no
// JSON: vem do cadastro semeado.
const REPORTS = [
  {
    path: "/reports/products",
    slug: "produtos",
    sheet: "Produtos",
    headers: ["Produto", "Quantidade", "Vendido", "Lucro estimado", "Margem"],
    query: "sort=name&order=asc",
    toRows: (body: unknown): Cell[][] =>
      productsReportSchema
        .parse(body)
        .data.map((row) => [
          row.productId === null ? `${row.name} (excluído)` : row.name,
          row.qty,
          reais(row.soldCents),
          reais(row.profitCents),
          ratio(row.marginBps),
        ]),
  },
  {
    path: "/reports/clients",
    slug: "clientes",
    sheet: "Clientes",
    headers: [
      "Cliente",
      "WhatsApp",
      "Compras",
      "Total",
      "Ticket médio",
      "Última compra",
    ],
    query: "sort=lastSoldAt&order=asc",
    toRows: (body: unknown, whatsappByName: Map<string, string>): Cell[][] =>
      clientsReportSchema
        .parse(body)
        .data.map((row) => [
          row.name,
          whatsappByName.get(row.name) ?? null,
          row.salesCount,
          reais(row.soldCents),
          reais(row.avgTicketCents),
          localDay(row.lastSoldAt),
        ]),
  },
  {
    path: "/reports/sales",
    slug: "vendas",
    sheet: "Vendas",
    headers: [
      "Data",
      "Cliente",
      "Itens",
      "Total",
      "Lucro estimado",
      "Situação",
    ],
    query: "sort=totalCents&order=asc",
    toRows: (body: unknown): Cell[][] =>
      salesReportSchema
        .parse(body)
        .data.map((row) => [
          localDay(row.soldAt),
          row.clientName,
          row.itemsQty,
          reais(row.totalCents),
          reais(row.profitCents),
          row.status === "open" ? "Em aberto" : "Concluída",
        ]),
  },
] as const;

const exportPath = (path: string): string => `${path}/export`;

const readWorkbook = async (response: Response) => {
  expect(response.status).toBe(HTTP_OK);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const sheets = await readXlsxFile(Buffer.from(bytes), { trim: false });
  const [data, summary] = sheets;
  if (!data || !summary) {
    throw new Error("a planilha deveria ter duas abas");
  }
  const xml = Object.entries(unzipSync(bytes))
    .filter(([path]) => path.startsWith("xl/worksheets/"))
    .map(([, part]) => strFromU8(part))
    .join("");

  return {
    sheetNames: sheets.map(({ sheet }) => sheet),
    header: data.data[0],
    rows: data.data.slice(1),
    summary: new Map(summary.data.map(([label, value]) => [label, value])),
    xml,
  };
};

describe("GET /reports/{products,clients,sales}/export (crm-reports-xlsx-export)", () => {
  let ctx: PgTestContext;

  beforeAll(async () => {
    ctx = await startPgContainer();
  }, CONTAINER_STARTUP_TIMEOUT_MS);

  afterEach(async () => {
    vi.restoreAllMocks();
    await ctx.truncateAll();
  });

  afterAll(async () => {
    await ctx?.stop();
  });

  const buildApp = (exportMaxRows?: number) => {
    const clock = () => new Date();
    return createApp({
      leadsService: createLeadsService({
        repository: createLeadsRepository(ctx.db),
        clock,
        generateId: () => crypto.randomUUID(),
      }),
      rateLimiter: createRateLimiter({
        max: RATE_LIMIT_MAX_REQUESTS,
        windowMs: RATE_LIMIT_WINDOW_MS,
        clock: () => Date.now(),
      }),
      authService: createAuthService({
        repository: createAuthRepository(ctx.db),
        clock,
        hasher: testPasswordHasher,
        generateToken: generateSecureToken,
      }),
      loginRateLimiter: createRateLimiter({
        max: LOGIN_RATE_LIMIT_MAX,
        windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
        clock: () => Date.now(),
      }),
      clientsService: createClientsService({
        repository: createClientsRepository(ctx.db),
      }),
      productsService: createProductsService({
        repository: createProductsRepository(ctx.db),
      }),
      salesService: createSalesService({
        repository: createSalesRepository(ctx.db),
        clock,
      }),
      ordersService: createOrdersService({
        repository: createOrdersRepository(ctx.db),
      }),
      dashboardService: createDashboardService({
        performanceRepository: createDashboardPerformanceRepository(ctx.db),
        todayRepository: createDashboardTodayRepository(ctx.db),
        clock: () => LATE_NIGHT_SAO_PAULO,
      }),
      appointmentsService: createAppointmentsService({
        repository: createAppointmentsRepository(ctx.db),
        clock,
      }),
      reportsService: createReportsService({
        repository: createReportsRepository(ctx.db),
        clock: () => LATE_NIGHT_SAO_PAULO,
        ...(exportMaxRows === undefined ? {} : { exportMaxRows }),
      }),
    });
  };

  const seedConsultant = async () => {
    const consultant = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);
    return { id: consultant.id, token: session.token };
  };

  const get = (
    url: string,
    token?: string,
    exportMaxRows?: number,
  ): Promise<Response> =>
    buildApp(exportMaxRows).handle(
      new Request(`http://localhost${url}`, {
        headers: token ? { authorization: `Bearer ${token}` } : {},
      }),
    );

  type SeedSale = {
    clientId?: string | null;
    clientName?: string;
    productId?: string | null;
    productName?: string;
    soldAt?: string;
    qty?: number;
    unitPriceCents?: number;
    costCents?: number;
  };

  const sell = async (
    consultantId: string,
    {
      clientId = null,
      clientName = "Avulsa",
      productId = null,
      productName = "Kit",
      soldAt = "2026-11-10T15:00:00.000Z",
      qty = 1,
      unitPriceCents = 1_000,
      costCents = 600,
    }: SeedSale = {},
  ): Promise<void> => {
    await createSale(ctx.db, consultantId, {
      status: "open",
      soldAt: new Date(soldAt),
      clientId,
      clientName,
      items: [{ productId, productName, qty, unitPriceCents, costCents }],
      receivables: [{ amountCents: qty * unitPriceCents, dueKind: "unknown" }],
    });
  };

  // `count` clientes, produtos e vendas distintos, com valores e datas que
  // embaralham as ordenações em relação à ordem de inserção.
  const seedRows = async (
    consultantId: string,
    count: number,
  ): Promise<Map<string, string>> => {
    const whatsappByName = new Map<string, string>();
    for (let index = 0; index < count; index += 1) {
      const suffix = String((index * 7) % count).padStart(2, "0");
      const name = `Linha ${suffix}`;
      const whatsapp = `011900000${suffix}`;
      const client = await createClient(ctx.db, consultantId, {
        name,
        whatsapp,
      });
      whatsappByName.set(name, whatsapp);
      await sell(consultantId, {
        clientId: client.id,
        clientName: name,
        productName: name,
        qty: 1 + (index % 3),
        unitPriceCents: 1_000 + ((index * 11) % count) * 100,
        soldAt: `2026-11-${String(1 + ((index * 3) % 28)).padStart(2, "0")}T15:00:00.000Z`,
      });
    }
    return whatsappByName;
  };

  describe.each(REPORTS)("$path/export", (report) => {
    const url = exportPath(report.path);

    it("responde 401 em JSON sem token e com token desconhecido (RF-01)", async () => {
      for (const token of [undefined, "token-desconhecido"]) {
        const response = await get(url, token);

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
        expect(response.headers.get("content-type")).toContain(
          "application/json",
        );
        expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
          "UNAUTHORIZED",
        );
      }
    });

    it.each([
      ["from=22/12/2026", "Informe a data inicial (data válida)"],
      ["to=2026-02-30", "Informe a data final (data válida)"],
      [
        "from=2014-12-31",
        "A data inicial deve estar entre 01/01/2015 e 31/12/2099",
      ],
      [
        "from=2026-12-10&to=2026-12-09",
        "A data inicial não pode ser depois da data final",
      ],
      [
        `search=${"a".repeat(101)}`,
        "A busca deve ter no máximo 100 caracteres",
      ],
      ["search=%00", "A busca contém caracteres inválidos"],
      ["sort=invalida", "Ordenação inválida"],
      ["order=up", "Direção de ordenação inválida"],
    ])(
      "rejeita %s com erro de validação em pt-BR (RF-02)",
      async (query, message) => {
        const { token } = await seedConsultant();

        const response = await get(`${url}?${query}`, token);

        expect(response.status).toBe(HTTP_UNPROCESSABLE_ENTITY);
        expect(apiErrorSchema.parse(await response.json())).toEqual({
          error: { code: "VALIDATION_ERROR", message },
        });
      },
    );

    it("devolve os três cabeçalhos exatos e nome com o período informado (RF-03, RF-04)", async () => {
      const { id, token } = await seedConsultant();
      await seedRows(id, 2);

      const response = await get(`${url}?${PERIOD}&search=Linha`, token);

      expect(response.status).toBe(HTTP_OK);
      expect(response.headers.get("content-type")).toBe(XLSX_CONTENT_TYPE);
      expect(response.headers.get("content-disposition")).toBe(
        `attachment; filename="relatorio-${report.slug}_2026-11-01_a_2026-11-30.xlsx"`,
      );
      expect(response.headers.get("cache-control")).toBe("no-store");
      const workbook = await readWorkbook(response);
      expect(workbook.sheetNames).toEqual([report.sheet, "Resumo"]);
      expect(workbook.header).toEqual(report.headers);
      expect(workbook.rows).toHaveLength(2);
    });

    it("sem período, nomeia o arquivo até o hoje local (RF-04)", async () => {
      const { token } = await seedConsultant();

      const response = await get(url, token);

      expect(response.headers.get("content-disposition")).toBe(
        `attachment; filename="relatorio-${report.slug}_2015-01-01_a_2026-12-22.xlsx"`,
      );
    });

    it("traz todas as linhas além da página, na ordem do relatório paginado, ignorando page/perPage (RF-02, RF-05)", async () => {
      const { id, token } = await seedConsultant();
      const whatsappByName = await seedRows(id, ROWS_BEYOND_ONE_PAGE);
      await sell(id, {
        productName: "Fora da busca",
        clientName: "Fora da busca",
      });
      const filters = `${PERIOD}&search=Linha&${report.query}`;

      const expected: Cell[][] = [];
      for (const page of [1, 2]) {
        const response = await get(
          `${report.path}?${filters}&page=${page}`,
          token,
        );
        expected.push(...report.toRows(await response.json(), whatsappByName));
      }
      const workbook = await readWorkbook(
        await get(`${url}?${filters}&page=2&perPage=1`, token),
      );

      expect(expected).toHaveLength(ROWS_BEYOND_ONE_PAGE);
      expect(workbook.rows).toEqual(expected);
      expect(workbook.summary.get("Busca")).toBe("Linha");
    });

    it("responde 422 com código próprio acima do limite e 200 exatamente nele (RF-06)", async () => {
      const { id, token } = await seedConsultant();
      await seedRows(id, 4);

      const tooLarge = await get(`${url}?${PERIOD}`, token, 3);

      expect(tooLarge.status).toBe(HTTP_UNPROCESSABLE_ENTITY);
      expect(tooLarge.headers.get("content-disposition")).toBeNull();
      expect(apiErrorSchema.parse(await tooLarge.json())).toEqual({
        error: {
          code: "REPORT_EXPORT_TOO_LARGE",
          message:
            "A exportação teria 4 linhas; o limite é 3. Reduza o período ou refine a busca.",
        },
      });

      const workbook = await readWorkbook(
        await get(`${url}?${PERIOD}`, token, 4),
      );
      expect(workbook.rows).toHaveLength(4);
    });

    it("não registra log ao exportar (RF-14)", async () => {
      const { id, token } = await seedConsultant();
      await seedRows(id, 2);
      const spies = (["log", "info", "warn", "error", "debug"] as const).map(
        (method) => vi.spyOn(console, method),
      );

      await get(`${url}?${PERIOD}&search=Linha`, token);
      await get(`${url}?${PERIOD}`, token, 1);

      for (const spy of spies) {
        expect(spy).not.toHaveBeenCalled();
      }
    });
  });

  it("Produtos: Resumo igual ao summary do relatório e excluído marcado (RF-09, RF-10)", async () => {
    const { id, token } = await seedConsultant();
    const product = await createProduct(ctx.db, id, { name: "Batom" });
    await sell(id, { productId: product.id, productName: "Batom", qty: 3 });
    await sell(id, { productName: "Base antiga", costCents: 1_200 });

    const { summary } = productsReportSchema.parse(
      await (await get(`/reports/products?${PERIOD}`, token)).json(),
    );
    const workbook = await readWorkbook(
      await get(`/reports/products/export?${PERIOD}`, token),
    );

    expect(workbook.rows.map((row) => row[0])).toEqual([
      "Batom",
      "Base antiga (excluído)",
    ]);
    expect(Object.fromEntries(workbook.summary)).toMatchObject({
      Relatório: "Produtos",
      Período: "01/11/2026 a 30/11/2026",
      Busca: "—",
      Ordenação: "Quantidade (decrescente)",
      Produtos: summary.productsCount,
      Unidades: summary.qty,
      Vendido: reais(summary.soldCents),
      "Lucro estimado": reais(summary.profitCents),
      Margem: ratio(summary.marginBps),
      "Gerado em": "22/12/2026 23:30",
    });
  });

  it("Clientes: Resumo igual ao summary, com as vendas sem cliente fora da busca (RF-10)", async () => {
    const { id, token } = await seedConsultant();
    await seedRows(id, 3);
    await sell(id, { unitPriceCents: 700 });
    const filters = `${PERIOD}&search=Linha 01`;

    const { summary } = clientsReportSchema.parse(
      await (await get(`/reports/clients?${filters}`, token)).json(),
    );
    const workbook = await readWorkbook(
      await get(`/reports/clients/export?${filters}`, token),
    );

    expect(summary.unlinked).toEqual({ salesCount: 1, soldCents: 700 });
    expect(Object.fromEntries(workbook.summary)).toMatchObject({
      Clientes: summary.clientsCount,
      Compras: summary.salesCount,
      Total: reais(summary.soldCents),
      "Ticket médio": reais(summary.avgTicketCents ?? Number.NaN),
      "Vendas sem cliente vinculada (todo o período)": 1,
      "Valor sem cliente vinculada (todo o período)": 7,
    });
  });

  it("Vendas: Resumo igual ao summary e datas no dia local (RF-08, RF-10)", async () => {
    const { id, token } = await seedConsultant();
    // 23:30 do dia 10 e 00:10 do dia 11 em São Paulo.
    await sell(id, { soldAt: "2026-11-11T02:30:00.000Z", clientName: "Bia" });
    await sell(id, { soldAt: "2026-11-11T03:10:00.000Z", clientName: "Ana" });

    const { summary } = salesReportSchema.parse(
      await (await get(`/reports/sales?${PERIOD}`, token)).json(),
    );
    const workbook = await readWorkbook(
      await get(`/reports/sales/export?${PERIOD}`, token),
    );

    expect(workbook.rows.map((row) => [row[0], row[1]])).toEqual([
      [new Date("2026-11-11T00:00:00.000Z"), "Ana"],
      [new Date("2026-11-10T00:00:00.000Z"), "Bia"],
    ]);
    expect(Object.fromEntries(workbook.summary)).toMatchObject({
      Vendas: summary.salesCount,
      Vendido: reais(summary.soldCents),
      "Lucro estimado": reais(summary.profitCents),
      "Ticket médio": reais(summary.avgTicketCents ?? Number.NaN),
      Margem: ratio(summary.marginBps),
    });
  });

  it("leva o WhatsApp só na exportação, como texto com zero à esquerda (RF-11)", async () => {
    const { id, token } = await seedConsultant();
    const client = await createClient(ctx.db, id, {
      name: "Ana",
      whatsapp: "011987654321",
    });
    await sell(id, { clientId: client.id, clientName: "Ana" });

    const workbook = await readWorkbook(
      await get(`/reports/clients/export?${PERIOD}`, token),
    );
    const json = await (await get(`/reports/clients?${PERIOD}`, token)).text();

    expect(workbook.rows[0]?.[1]).toBe("011987654321");
    expect(json).not.toContain("whatsapp");
    expect(json).not.toContain("011987654321");
  });

  it.each(["=1+1", "@cmd"])(
    "grava o nome %s como texto literal, sem fórmula (RF-12)",
    async (name) => {
      const { id, token } = await seedConsultant();
      const client = await createClient(ctx.db, id, { name });
      const product = await createProduct(ctx.db, id, { name });
      await sell(id, {
        clientId: client.id,
        clientName: name,
        productId: product.id,
        productName: name,
      });

      for (const [path, column] of [
        ["/reports/products", 0],
        ["/reports/clients", 0],
        ["/reports/sales", 1],
      ] as const) {
        const workbook = await readWorkbook(
          await get(`${exportPath(path)}?${PERIOD}`, token),
        );

        expect(workbook.rows[0]?.[column]).toBe(name);
        expect(workbook.xml).not.toMatch(/<f[\s/>]/);
      }
    },
  );

  it("conjunto vazio traz só cabeçalhos, somas em zero e médias vazias (RF-13)", async () => {
    const { token } = await seedConsultant();
    const expected = {
      "/reports/products": {
        Produtos: 0,
        Unidades: 0,
        Vendido: 0,
        "Lucro estimado": 0,
        Margem: null,
      },
      "/reports/clients": {
        Clientes: 0,
        Compras: 0,
        Total: 0,
        "Ticket médio": null,
        "Vendas sem cliente vinculada (todo o período)": 0,
        "Valor sem cliente vinculada (todo o período)": 0,
      },
      "/reports/sales": {
        Vendas: 0,
        Vendido: 0,
        "Lucro estimado": 0,
        "Ticket médio": null,
        Margem: null,
      },
    };

    for (const [path, totals] of Object.entries(expected)) {
      const workbook = await readWorkbook(
        await get(`${exportPath(path)}?${PERIOD}`, token),
      );

      expect(workbook.rows).toEqual([]);
      expect(Object.fromEntries(workbook.summary)).toMatchObject(totals);
    }
  });

  it("não traz linhas nem totais de outra consultora (RF-14)", async () => {
    const mine = await seedConsultant();
    const other = await seedConsultant();
    await seedRows(other.id, 3);
    await sell(other.id, { unitPriceCents: 700 });

    for (const { path } of REPORTS) {
      const workbook = await readWorkbook(
        await get(`${exportPath(path)}?${PERIOD}`, mine.token),
      );

      expect(workbook.rows).toEqual([]);
      expect(workbook.summary.get("Vendido") ?? 0).toBe(0);
      expect(workbook.summary.get("Total") ?? 0).toBe(0);
      expect(
        workbook.summary.get("Vendas sem cliente vinculada (todo o período)") ??
          0,
      ).toBe(0);
    }
  });

  it("as seis rotas /reports/* coexistem no mesmo app", async () => {
    const { token } = await seedConsultant();
    const app = buildApp();
    const request = (url: string) =>
      app.handle(
        new Request(`http://localhost${url}`, {
          headers: { authorization: `Bearer ${token}` },
        }),
      );

    for (const { path } of REPORTS) {
      const report = await request(path);
      const file = await request(exportPath(path));

      expect(report.headers.get("content-type")).toContain("application/json");
      expect(await report.json()).toMatchObject({ data: [], total: 0 });
      expect(file.headers.get("content-type")).toBe(XLSX_CONTENT_TYPE);
    }
  });
});

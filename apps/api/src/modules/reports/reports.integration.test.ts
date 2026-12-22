import {
  apiErrorSchema,
  averageTicketCents,
  clientsReportSchema,
  dashboardPerformanceSchema,
  productsReportSchema,
  salesReportSchema,
} from "@clientela/shared";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  createClient,
  createConsultant,
  createConsultantSession,
  createProduct,
  createSale,
  type SaleFactoryItem,
} from "../../../test/factories";
import { testPasswordHasher } from "../../../test/factories/consultants";
import {
  type PgTestContext,
  startPgContainer,
} from "../../../test/helpers/pg-container";
import { createApp } from "../../app";
import { products } from "../../db/schema";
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

// 23:30 de 22/12 em São Paulo — já é 23/12 em UTC.
const LATE_NIGHT_SAO_PAULO = new Date("2026-12-23T02:30:00.000Z");

const REPORTS = [
  { path: "/reports/products", schema: productsReportSchema },
  { path: "/reports/clients", schema: clientsReportSchema },
  { path: "/reports/sales", schema: salesReportSchema },
] as const;

describe("GET /reports/{products,clients,sales} (crm-reports)", () => {
  let ctx: PgTestContext;

  beforeAll(async () => {
    ctx = await startPgContainer();
  }, CONTAINER_STARTUP_TIMEOUT_MS);

  afterEach(async () => {
    await ctx.truncateAll();
  });

  afterAll(async () => {
    await ctx?.stop();
  });

  const buildApp = () => {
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
        // Mesmo relógio dos relatórios: o mês reconciliado é sempre passado.
        clock: () => LATE_NIGHT_SAO_PAULO,
      }),
      appointmentsService: createAppointmentsService({
        repository: createAppointmentsRepository(ctx.db),
        clock,
      }),
      reportsService: createReportsService({
        repository: createReportsRepository(ctx.db),
        clock: () => LATE_NIGHT_SAO_PAULO,
      }),
    });
  };

  const seedSessionToken = async (): Promise<string> => {
    const consultant = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);
    return session.token;
  };

  const get = (url: string, token?: string): Promise<Response> =>
    buildApp().handle(
      new Request(`http://localhost${url}`, {
        headers: token ? { authorization: `Bearer ${token}` } : {},
      }),
    );

  describe.each(REPORTS)("$path", ({ path, schema }) => {
    it("responde 401 no formato padrão sem token e com token desconhecido", async () => {
      for (const token of [undefined, "token-desconhecido"]) {
        const response = await get(path, token);

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
        expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
          "UNAUTHORIZED",
        );
      }
    });

    it("responde 200 com sessão, período padrão até o hoje local e defaults de paginação", async () => {
      const response = await get(path, await seedSessionToken());

      expect(response.status).toBe(HTTP_OK);
      const body = schema.parse(await response.json());
      expect(body).toMatchObject({
        period: { from: "2015-01-01", to: "2026-12-22" },
        data: [],
        page: 1,
        perPage: 20,
        total: 0,
      });
    });

    it("devolve somas zeradas e médias nulas sem linhas", async () => {
      const response = await get(path, await seedSessionToken());
      const { summary } = schema.parse(await response.json());

      for (const [key, value] of Object.entries(summary)) {
        if (key === "avgTicketCents" || key === "marginBps") {
          expect(value).toBeNull();
        } else if (key === "unlinked") {
          expect(value).toEqual({ salesCount: 0, soldCents: 0 });
        } else {
          expect(value).toBe(0);
        }
      }
    });

    it("from no futuro sem to responde o período from..from, vazio", async () => {
      const response = await get(
        `${path}?from=2027-03-10`,
        await seedSessionToken(),
      );

      expect(response.status).toBe(HTTP_OK);
      expect(schema.parse(await response.json())).toMatchObject({
        period: { from: "2027-03-10", to: "2027-03-10" },
        data: [],
        total: 0,
      });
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
      ["page=0", "A página deve ser no mínimo 1"],
      ["perPage=101", "O limite por página deve ser no máximo 100"],
    ])("rejeita %s com erro de validação em pt-BR", async (query, message) => {
      const response = await get(`${path}?${query}`, await seedSessionToken());

      expect(response.status).toBe(HTTP_UNPROCESSABLE_ENTITY);
      expect(apiErrorSchema.parse(await response.json())).toEqual({
        error: { code: "VALIDATION_ERROR", message },
      });
    });
  });

  it("/reports/products devolve a linha e os totais só da consultora da sessão", async () => {
    const consultant = await createConsultant(ctx.db);
    const other = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);
    for (const owner of [consultant.id, other.id]) {
      await createSale(ctx.db, owner, {
        status: "open",
        soldAt: new Date("2026-12-10T15:00:00.000Z"),
        items: [
          {
            productName: "Kit 100% Puro",
            qty: 2,
            unitPriceCents: 1_500,
            costCents: 1_000,
          },
        ],
        receivables: [{ amountCents: 3_000, dueKind: "unknown" }],
      });
    }

    const response = await get(
      `/reports/products?search=${encodeURIComponent("100%")}`,
      session.token,
    );

    expect(response.status).toBe(HTTP_OK);
    expect(productsReportSchema.parse(await response.json())).toMatchObject({
      data: [
        {
          productId: null,
          name: "Kit 100% Puro",
          qty: 2,
          soldCents: 3_000,
          profitCents: 1_000,
          marginBps: 3_333,
        },
      ],
      summary: { productsCount: 1, qty: 2, soldCents: 3_000 },
      total: 1,
    });
  });

  it.each([
    ["/reports/products", "soldAt"],
    ["/reports/clients", "qty"],
    ["/reports/sales", "name"],
  ])("%s rejeita o sort %s, de outro relatório", async (path, sort) => {
    const response = await get(
      `${path}?sort=${sort}`,
      await seedSessionToken(),
    );

    expect(response.status).toBe(HTTP_UNPROCESSABLE_ENTITY);
    expect(apiErrorSchema.parse(await response.json()).error.message).toBe(
      "Ordenação inválida",
    );
  });

  const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

  it("entrega soldAt e lastSoldAt em ISO UTC, sem WhatsApp nas clientes", async () => {
    const consultant = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);
    const client = await createClient(ctx.db, consultant.id, {
      name: "Ana",
      whatsapp: "11955554444",
    });
    await createSale(ctx.db, consultant.id, {
      status: "open",
      soldAt: new Date("2026-12-10T15:30:45.123Z"),
      clientId: client.id,
      items: [
        { productName: "Kit", qty: 1, unitPriceCents: 900, costCents: 500 },
      ],
      receivables: [{ amountCents: 900, dueKind: "unknown" }],
    });

    const salesBody = salesReportSchema.parse(
      await (await get("/reports/sales", session.token)).json(),
    );
    const clientsText = await (
      await get("/reports/clients", session.token)
    ).text();
    const clientsBody = clientsReportSchema.parse(JSON.parse(clientsText));

    expect(salesBody.data[0]?.soldAt).toMatch(ISO_INSTANT);
    expect(salesBody.data[0]?.soldAt).toBe("2026-12-10T15:30:45.123Z");
    expect(clientsBody.data[0]?.lastSoldAt).toBe("2026-12-10T15:30:45.123Z");
    expect(clientsText).not.toContain("whatsapp");
    expect(clientsText).not.toContain("11955554444");
    expect(Object.keys(JSON.parse(clientsText).data[0]).toSorted()).toEqual([
      "avgTicketCents",
      "clientId",
      "lastSoldAt",
      "name",
      "salesCount",
      "soldCents",
    ]);
  });

  it("período só com vendas sem cliente: total 0 e unlinked preenchido", async () => {
    const consultant = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);
    await createSale(ctx.db, consultant.id, {
      status: "open",
      soldAt: new Date("2026-12-10T15:00:00.000Z"),
      items: [
        { productName: "Kit", qty: 1, unitPriceCents: 900, costCents: 500 },
      ],
      receivables: [{ amountCents: 900, dueKind: "unknown" }],
    });

    const response = await get("/reports/clients", session.token);

    expect(clientsReportSchema.parse(await response.json())).toMatchObject({
      data: [],
      total: 0,
      summary: {
        salesCount: 0,
        avgTicketCents: null,
        unlinked: { salesCount: 1, soldCents: 900 },
      },
    });
  });

  // Cenário misto de novembro/2026: abertas, concluídas, canceladas, com e sem
  // cliente, produto excluído, prejuízo, borda de mês e empates no top 5.
  const seedReconciliation = async (): Promise<string> => {
    const consultant = await createConsultant(ctx.db);
    const session = await createConsultantSession(ctx.db, consultant.id);

    const clientIds = new Map<string, string>();
    for (const name of ["Ana", "Bia", "Carla", "Duda", "Eva", "Fabi"]) {
      const client = await createClient(ctx.db, consultant.id, { name });
      clientIds.set(name, client.id);
    }
    const deleted = await createProduct(ctx.db, consultant.id, {
      name: "Excluido",
    });

    const item = (
      productName: string,
      qty: number,
      unitPriceCents: number,
      costCents: number,
      productId: string | null = null,
    ): SaleFactoryItem => ({
      productId,
      productName,
      qty,
      unitPriceCents,
      costCents,
    });

    type Seed = {
      client?: string;
      items: SaleFactoryItem[];
      status?: "open" | "completed" | "canceled";
      soldAt?: string;
    };
    const seeds: Seed[] = [
      { client: "Ana", items: [item("Alfa", 3, 1_000, 600)] },
      {
        client: "Ana",
        items: [item("Excluido", 2, 2_000, 1_000, deleted.id)],
        status: "completed",
      },
      { client: "Bia", items: [item("Bravo", 2, 1_000, 700)] },
      { client: "Carla", items: [item("Charlie", 2, 1_000, 700)] },
      // Duda empata em valor com Bia e Carla, com mais compras.
      { client: "Duda", items: [item("Delta", 1, 1_000, 1_800)] },
      { client: "Duda", items: [item("Delta", 1, 1_000, 1_800)] },
      { client: "Eva", items: [item("Echo", 2, 900, 100)] },
      { client: "Fabi", items: [item("Foxtrot", 1, 501, 100)] },
      { items: [item("Golf", 2, 1_000, 400)], status: "completed" },
      // 30/11 23:30 local entra; 01/12 00:10 local fica de fora.
      {
        items: [item("Hotel", 1, 100, 50)],
        soldAt: "2026-12-01T02:30:00.000Z",
      },
      {
        client: "Ana",
        items: [item("Fora", 50, 1_000, 1)],
        soldAt: "2026-12-01T03:10:00.000Z",
      },
      {
        client: "Fabi",
        items: [item("Cancelado", 40, 1_000, 1)],
        status: "canceled",
      },
    ];

    for (const seed of seeds) {
      const status = seed.status ?? "open";
      const soldAt = new Date(seed.soldAt ?? "2026-11-10T15:00:00.000Z");
      const total = seed.items.reduce(
        (sum, entry) => sum + entry.qty * entry.unitPriceCents,
        0,
      );
      await createSale(ctx.db, consultant.id, {
        status,
        soldAt,
        delivered: status === "completed",
        clientId: seed.client ? (clientIds.get(seed.client) ?? null) : null,
        items: seed.items,
        receivables: [
          {
            amountCents: total,
            dueKind: "unknown",
            paidAt: status === "completed" ? soldAt : null,
          },
        ],
      });
    }
    await ctx.db.delete(products).where(eq(products.id, deleted.id));

    return session.token;
  };

  it("reconcilia os três relatórios com o painel do mesmo mês (RF-27)", async () => {
    const token = await seedReconciliation();
    const range = "from=2026-11-01&to=2026-11-30";
    const read = async (url: string): Promise<unknown> => {
      const response = await get(url, token);
      expect(response.status).toBe(HTTP_OK);
      return response.json();
    };

    const dashboard = dashboardPerformanceSchema.parse(
      await read("/dashboard/performance?period=month&month=2026-11"),
    );
    const salesBody = salesReportSchema.parse(
      await read(`/reports/sales?${range}&perPage=100`),
    );
    const productsBody = productsReportSchema.parse(
      await read(`/reports/products?${range}&perPage=100`),
    );
    const clientsBody = clientsReportSchema.parse(
      await read(`/reports/clients?${range}&perPage=100`),
    );
    const { current } = dashboard;

    // Valores conferidos à mão, para os dois lados não errarem juntos.
    expect(current).toMatchObject({
      soldCents: 17_401,
      profitCents: 6_051,
      soldCount: 10,
    });

    expect(salesBody.summary.soldCents).toBe(current.soldCents);
    expect(salesBody.summary.profitCents).toBe(current.profitCents);
    expect(salesBody.total).toBe(current.soldCount);
    // 17401 / 10 não é exato.
    expect(salesBody.summary.avgTicketCents).toBe(1_740);
    expect(salesBody.summary.avgTicketCents).toBe(
      averageTicketCents(current.soldCents, current.soldCount),
    );

    expect(productsBody.summary.profitCents).toBe(current.profitCents);
    expect(productsBody.summary.qty).toBe(17);
    expect(productsBody.summary.qty).toBe(
      salesBody.data.reduce((sum, row) => sum + row.itemsQty, 0),
    );

    expect(
      clientsBody.summary.soldCents + clientsBody.summary.unlinked.soldCents,
    ).toBe(current.soldCents);
    expect(
      clientsBody.summary.salesCount + clientsBody.summary.unlinked.salesCount,
    ).toBe(current.soldCount);

    const topProductRows = productsBody.data
      .slice(0, 5)
      .map(({ productId, name, qty, soldCents }) => ({
        productId,
        name,
        qty,
        soldCents,
      }));
    expect(topProductRows).toEqual(dashboard.topProducts);
    expect(topProductRows.map((row) => row.name)).toEqual([
      "Alfa",
      "Excluido",
      "Bravo",
      "Charlie",
      "Delta",
    ]);

    const topClientRows = clientsBody.data
      .slice(0, 5)
      .map(({ clientId, name, salesCount, soldCents }) => ({
        clientId,
        name,
        salesCount,
        soldCents,
      }));
    expect(topClientRows).toEqual(dashboard.topClients);
    expect(topClientRows.map((row) => row.name)).toEqual([
      "Ana",
      "Duda",
      "Bia",
      "Carla",
      "Eva",
    ]);
  });
});

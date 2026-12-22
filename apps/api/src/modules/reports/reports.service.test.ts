import {
  clientsReportExportQuerySchema,
  clientsReportQuerySchema,
  clientsReportSchema,
  productsReportExportQuerySchema,
  productsReportQuerySchema,
  productsReportSchema,
  salesReportExportQuerySchema,
  salesReportQuerySchema,
  salesReportSchema,
} from "@clientela/shared";
import readXlsxFile from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import { ReportExportTooLargeError } from "./reports.errors";
import {
  type ClientsReportData,
  createReportsService,
  type ProductsReportData,
  type ReportExportFile,
  type ReportsRepositoryPort,
  type SalesReportData,
} from "./reports.service";

const CONSULTANT_ID = "0199a000-0000-7000-8000-000000000001";
const PRODUCT_ID = "0199a000-0000-7000-8000-000000000002";
const CLIENT_ID = "0199a000-0000-7000-8000-000000000003";
const SALE_ID = "0199a000-0000-7000-8000-000000000004";

// 23:30 de 22/12 em São Paulo — já é 23/12 em UTC.
const LATE_NIGHT_SAO_PAULO = new Date("2026-12-23T02:30:00.000Z");

const PRODUCTS_DATA: ProductsReportData = {
  summary: {
    productsCount: 7,
    qty: 9,
    soldCents: 9000,
    profitCents: 3000,
    marginBps: 3333,
  },
  data: [
    {
      productId: PRODUCT_ID,
      name: "Batom",
      qty: 2,
      soldCents: 2000,
      profitCents: 500,
      marginBps: 2500,
    },
  ],
};

const CLIENTS_DATA: ClientsReportData = {
  summary: {
    clientsCount: 4,
    salesCount: 6,
    soldCents: 6000,
    avgTicketCents: 1000,
    unlinked: { salesCount: 1, soldCents: 700 },
  },
  data: [
    {
      clientId: CLIENT_ID,
      name: "Cliente",
      salesCount: 2,
      soldCents: 3000,
      avgTicketCents: 1500,
      lastSoldAt: "2026-12-10T15:00:00.000Z",
    },
  ],
};

const SALES_DATA: SalesReportData = {
  summary: {
    salesCount: 5,
    soldCents: 5000,
    profitCents: -100,
    avgTicketCents: 1000,
    marginBps: -200,
  },
  data: [
    {
      saleId: SALE_ID,
      soldAt: "2026-12-10T15:00:00.000Z",
      clientId: null,
      clientName: "Avulsa",
      itemsQty: 1,
      totalCents: 1000,
      profitCents: -20,
      status: "open",
    },
  ],
};

type Call = { consultantId: string; params: unknown };

const buildService = (
  now: Date = LATE_NIGHT_SAO_PAULO,
  exportMaxRows?: number,
) => {
  const calls: Call[] = [];
  const record = <Data>(data: Data) => {
    return async (consultantId: string, params: unknown): Promise<Data> => {
      calls.push({ consultantId, params });
      return data;
    };
  };
  const repository: ReportsRepositoryPort = {
    getProductsReport: record(PRODUCTS_DATA),
    getClientsReport: record(CLIENTS_DATA),
    getSalesReport: record(SALES_DATA),
    getClientsExport: record({
      summary: CLIENTS_DATA.summary,
      data: CLIENTS_DATA.data.map((row) => ({
        ...row,
        whatsapp: "011987654321",
      })),
    }),
  };
  const service = createReportsService({
    repository,
    clock: () => now,
    ...(exportMaxRows === undefined ? {} : { exportMaxRows }),
  });
  return { service, calls };
};

describe("reports service — período (RF-04/RF-05)", () => {
  it("sem from/to resolve de 2015-01-01 até o hoje local, não o dia em UTC", async () => {
    const { service, calls } = buildService();

    const report = await service.getProductsReport(
      CONSULTANT_ID,
      productsReportQuerySchema.parse({}),
    );

    expect(report.period).toEqual({ from: "2015-01-01", to: "2026-12-22" });
    expect(calls[0]?.params).toMatchObject({
      bounds: {
        startUtc: "2015-01-01T02:00:00.000Z",
        endUtc: "2026-12-23T03:00:00.000Z",
      },
    });
  });

  it("from no futuro sem to vira o período de um dia from..from", async () => {
    const { service, calls } = buildService();

    const report = await service.getSalesReport(
      CONSULTANT_ID,
      salesReportQuerySchema.parse({ from: "2027-03-10" }),
    );

    expect(report.period).toEqual({ from: "2027-03-10", to: "2027-03-10" });
    expect(calls[0]?.params).toMatchObject({
      bounds: {
        startUtc: "2027-03-10T03:00:00.000Z",
        endUtc: "2027-03-11T03:00:00.000Z",
      },
    });
  });

  it("converte o período informado, com os dois dias inclusivos", async () => {
    const { service, calls } = buildService();

    await service.getClientsReport(
      CONSULTANT_ID,
      clientsReportQuerySchema.parse({ from: "2026-11-01", to: "2026-11-30" }),
    );

    expect(calls[0]?.params).toMatchObject({
      bounds: {
        startUtc: "2026-11-01T03:00:00.000Z",
        endUtc: "2026-12-01T03:00:00.000Z",
      },
    });
  });
});

describe("reports service — repository e resposta (RF-06)", () => {
  it("repassa consultora, busca, ordenação e paginação", async () => {
    const { service, calls } = buildService();

    await service.getProductsReport(
      CONSULTANT_ID,
      productsReportQuerySchema.parse({
        search: " batom ",
        sort: "name",
        order: "asc",
        page: "3",
        perPage: "10",
      }),
    );

    expect(calls[0]?.consultantId).toBe(CONSULTANT_ID);
    expect(calls[0]?.params).toMatchObject({
      search: "batom",
      sort: "name",
      order: "asc",
      limit: 10,
      offset: 20,
    });
  });

  it("monta o relatório de produtos com total = productsCount", async () => {
    const { service } = buildService();

    const report = await service.getProductsReport(
      CONSULTANT_ID,
      productsReportQuerySchema.parse({ page: "2", perPage: "1" }),
    );

    expect(productsReportSchema.parse(report)).toEqual({
      period: { from: "2015-01-01", to: "2026-12-22" },
      ...PRODUCTS_DATA,
      page: 2,
      perPage: 1,
      total: 7,
    });
  });

  it("monta o relatório de clientes com total = clientsCount", async () => {
    const { service } = buildService();

    const report = await service.getClientsReport(
      CONSULTANT_ID,
      clientsReportQuerySchema.parse({}),
    );

    expect(clientsReportSchema.parse(report)).toEqual({
      period: { from: "2015-01-01", to: "2026-12-22" },
      ...CLIENTS_DATA,
      page: 1,
      perPage: 20,
      total: 4,
    });
  });

  it("monta o relatório de vendas com total = salesCount", async () => {
    const { service } = buildService();

    const report = await service.getSalesReport(
      CONSULTANT_ID,
      salesReportQuerySchema.parse({}),
    );

    expect(salesReportSchema.parse(report)).toEqual({
      period: { from: "2015-01-01", to: "2026-12-22" },
      ...SALES_DATA,
      page: 1,
      perPage: 20,
      total: 5,
    });
  });
});

// Cada caso: método de exportação, total do conjunto no fake e nome esperado.
const EXPORTS = [
  {
    kind: "produtos",
    total: PRODUCTS_DATA.summary.productsCount,
    run: (service: ReturnType<typeof buildService>["service"], raw: object) =>
      service.exportProductsReport(
        CONSULTANT_ID,
        productsReportExportQuerySchema.parse(raw),
      ),
  },
  {
    kind: "clientes",
    total: CLIENTS_DATA.summary.clientsCount,
    run: (service: ReturnType<typeof buildService>["service"], raw: object) =>
      service.exportClientsReport(
        CONSULTANT_ID,
        clientsReportExportQuerySchema.parse(raw),
      ),
  },
  {
    kind: "vendas",
    total: SALES_DATA.summary.salesCount,
    run: (service: ReturnType<typeof buildService>["service"], raw: object) =>
      service.exportSalesReport(
        CONSULTANT_ID,
        salesReportExportQuerySchema.parse(raw),
      ),
  },
];

const readSheets = (file: ReportExportFile) =>
  readXlsxFile(Buffer.from(file.content));

describe.each(EXPORTS)(
  "reports service — exportação de $kind (RF-04..RF-06)",
  ({ kind, total, run }) => {
    it("com o total igual ao limite gera o arquivo, pedindo do início até o limite", async () => {
      const { service, calls } = buildService(LATE_NIGHT_SAO_PAULO, total);

      const file = await run(service, {});

      expect(await readSheets(file)).toHaveLength(2);
      expect(calls).toHaveLength(1);
      expect(calls[0]?.consultantId).toBe(CONSULTANT_ID);
      expect(calls[0]?.params).toMatchObject({ limit: total, offset: 0 });
    });

    it("com uma linha acima do limite não gera arquivo e informa os dois números", async () => {
      const { service } = buildService(LATE_NIGHT_SAO_PAULO, total - 1);

      const failure = run(service, {});

      await expect(failure).rejects.toBeInstanceOf(ReportExportTooLargeError);
      await expect(failure).rejects.toMatchObject({
        total,
        max: total - 1,
        message: `A exportação teria ${total} linhas; o limite é ${total - 1}. Reduza o período ou refine a busca.`,
      });
    });

    it("sem from/to usa o hoje local no nome e a geração no relógio injetado", async () => {
      const { service, calls } = buildService();

      const file = await run(service, { search: "maria" });

      expect(file.filename).toBe(
        `relatorio-${kind}_2015-01-01_a_2026-12-22.xlsx`,
      );
      expect(calls[0]?.params).toMatchObject({
        search: "maria",
        limit: 10_000,
        bounds: { endUtc: "2026-12-23T03:00:00.000Z" },
      });
      const summarySheet = (await readSheets(file))[1];
      expect(summarySheet?.data).toContainEqual([
        "Gerado em",
        "22/12/2026 23:30",
      ]);
    });
  },
);

describe("ReportExportTooLargeError", () => {
  it("formata os números em pt-BR", () => {
    expect(new ReportExportTooLargeError(12_345, 10_000).message).toBe(
      "A exportação teria 12.345 linhas; o limite é 10.000. Reduza o período ou refine a busca.",
    );
  });
});

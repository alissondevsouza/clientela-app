import {
  appLocalDateIso,
  type ClientsReport,
  type ClientsReportExportQuery,
  type ClientsReportQuery,
  type ClientsReportRow,
  type ClientsReportSort,
  type ClientsReportSummary,
  type PaginationQuery,
  type ProductsReport,
  type ProductsReportExportQuery,
  type ProductsReportQuery,
  type ProductsReportRow,
  type ProductsReportSort,
  type ProductsReportSummary,
  periodBoundsUtc,
  REPORT_EXPORT_MAX_ROWS,
  type ReportKind,
  type ReportOrder,
  type ReportPeriod,
  reportExportFilename,
  resolveReportPeriod,
  type SalesReport,
  type SalesReportExportQuery,
  type SalesReportQuery,
  type SalesReportRow,
  type SalesReportSort,
  type SalesReportSummary,
} from "@clientela/shared";
import type { PeriodBounds } from "../../db/derived-expressions";
import { ReportExportTooLargeError } from "./reports.errors";
import {
  buildClientsWorkbook,
  buildProductsWorkbook,
  buildSalesWorkbook,
} from "./reports-xlsx";

// Recorte já resolvido que o repository recebe: o período chega como instantes
// UTC (nunca datas locais — ADR-0018) e a paginação como `limit`/`offset`.
export type ReportQueryParams<Sort extends string> = {
  bounds: PeriodBounds;
  search: string | undefined;
  sort: Sort;
  order: ReportOrder;
  limit: number;
  offset: number;
};

// `summary` agrega o conjunto filtrado inteiro; `data` é só a página pedida.
export type ProductsReportData = {
  summary: ProductsReportSummary;
  data: ProductsReportRow[];
};

export type ClientsReportData = {
  summary: ClientsReportSummary;
  data: ClientsReportRow[];
};

// O WhatsApp só existe no caminho de exportação (RF-11).
export type ClientsExportData = {
  summary: ClientsReportSummary;
  data: (ClientsReportRow & { whatsapp: string })[];
};

export type SalesReportData = {
  summary: SalesReportSummary;
  data: SalesReportRow[];
};

export type ReportsRepositoryPort = {
  getProductsReport: (
    consultantId: string,
    params: ReportQueryParams<ProductsReportSort>,
  ) => Promise<ProductsReportData>;
  getClientsReport: (
    consultantId: string,
    params: ReportQueryParams<ClientsReportSort>,
  ) => Promise<ClientsReportData>;
  getSalesReport: (
    consultantId: string,
    params: ReportQueryParams<SalesReportSort>,
  ) => Promise<SalesReportData>;
  getClientsExport: (
    consultantId: string,
    params: ReportQueryParams<ClientsReportSort>,
  ) => Promise<ClientsExportData>;
};

export type ReportsClock = () => Date;

export type ReportsServiceDeps = {
  repository: ReportsRepositoryPort;
  clock: ReportsClock;
  exportMaxRows?: number;
};

export type ReportExportFile = {
  filename: string;
  content: Uint8Array<ArrayBuffer>;
};

export type ReportsService = ReturnType<typeof createReportsService>;

type ReportFilters<Sort extends string> = {
  from?: string | undefined;
  to?: string | undefined;
  search?: string | undefined;
  sort: Sort;
  order: ReportOrder;
};

export const createReportsService = ({
  repository,
  clock,
  exportMaxRows = REPORT_EXPORT_MAX_ROWS,
}: ReportsServiceDeps) => {
  // Relatório e exportação resolvem o período pelo mesmo caminho (RF-02).
  const resolveFilters = <Sort extends string>(
    query: ReportFilters<Sort>,
    now: Date,
  ) => {
    const todayIso = appLocalDateIso(now.toISOString());
    const period = resolveReportPeriod(query, todayIso);

    return {
      period,
      filters: {
        bounds: periodBoundsUtc(period.from, period.to),
        search: query.search,
        sort: query.sort,
        order: query.order,
      },
    };
  };

  const resolveRequest = <Sort extends string>(
    query: ReportFilters<Sort> & PaginationQuery,
  ): { period: ReportPeriod; params: ReportQueryParams<Sort> } => {
    const { period, filters } = resolveFilters(query, clock());

    return {
      period,
      params: {
        ...filters,
        limit: query.perPage,
        offset: (query.page - 1) * query.perPage,
      },
    };
  };

  const getProductsReport = async (
    consultantId: string,
    query: ProductsReportQuery,
  ): Promise<ProductsReport> => {
    const { period, params } = resolveRequest(query);
    const { summary, data } = await repository.getProductsReport(
      consultantId,
      params,
    );

    return {
      period,
      summary,
      data,
      page: query.page,
      perPage: query.perPage,
      total: summary.productsCount,
    };
  };

  const getClientsReport = async (
    consultantId: string,
    query: ClientsReportQuery,
  ): Promise<ClientsReport> => {
    const { period, params } = resolveRequest(query);
    const { summary, data } = await repository.getClientsReport(
      consultantId,
      params,
    );

    return {
      period,
      summary,
      data,
      page: query.page,
      perPage: query.perPage,
      total: summary.clientsCount,
    };
  };

  const getSalesReport = async (
    consultantId: string,
    query: SalesReportQuery,
  ): Promise<SalesReport> => {
    const { period, params } = resolveRequest(query);
    const { summary, data } = await repository.getSalesReport(
      consultantId,
      params,
    );

    return {
      period,
      summary,
      data,
      page: query.page,
      perPage: query.perPage,
      total: summary.salesCount,
    };
  };

  // O `limit` garante que nunca se carregam mais linhas que o máximo; o total
  // do mesmo snapshot diz se o conjunto passou dele.
  const resolveExport = <Sort extends string>(query: ReportFilters<Sort>) => {
    const generatedAt = clock();
    const { period, filters } = resolveFilters(query, generatedAt);
    const params: ReportQueryParams<Sort> = {
      ...filters,
      limit: exportMaxRows,
      offset: 0,
    };

    return { period, params, generatedAt };
  };

  const assertExportable = (total: number): void => {
    if (total > exportMaxRows) {
      throw new ReportExportTooLargeError(total, exportMaxRows);
    }
  };

  const toExportFile = (
    kind: ReportKind,
    period: ReportPeriod,
    content: Uint8Array<ArrayBuffer>,
  ): ReportExportFile => ({
    filename: reportExportFilename(kind, period),
    content,
  });

  const exportProductsReport = async (
    consultantId: string,
    query: ProductsReportExportQuery,
  ): Promise<ReportExportFile> => {
    const { period, params, generatedAt } = resolveExport(query);
    const { summary, data } = await repository.getProductsReport(
      consultantId,
      params,
    );
    assertExportable(summary.productsCount);

    const content = await buildProductsWorkbook({
      period,
      search: params.search,
      sort: params.sort,
      order: params.order,
      summary,
      rows: data,
      generatedAt,
    });
    return toExportFile("products", period, content);
  };

  const exportClientsReport = async (
    consultantId: string,
    query: ClientsReportExportQuery,
  ): Promise<ReportExportFile> => {
    const { period, params, generatedAt } = resolveExport(query);
    const { summary, data } = await repository.getClientsExport(
      consultantId,
      params,
    );
    assertExportable(summary.clientsCount);

    const content = await buildClientsWorkbook({
      period,
      search: params.search,
      sort: params.sort,
      order: params.order,
      summary,
      rows: data,
      generatedAt,
    });
    return toExportFile("clients", period, content);
  };

  const exportSalesReport = async (
    consultantId: string,
    query: SalesReportExportQuery,
  ): Promise<ReportExportFile> => {
    const { period, params, generatedAt } = resolveExport(query);
    const { summary, data } = await repository.getSalesReport(
      consultantId,
      params,
    );
    assertExportable(summary.salesCount);

    const content = await buildSalesWorkbook({
      period,
      search: params.search,
      sort: params.sort,
      order: params.order,
      summary,
      rows: data,
      generatedAt,
    });
    return toExportFile("sales", period, content);
  };

  return {
    getProductsReport,
    getClientsReport,
    getSalesReport,
    exportProductsReport,
    exportClientsReport,
    exportSalesReport,
  };
};

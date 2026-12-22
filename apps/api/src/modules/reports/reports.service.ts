import {
  appLocalDateIso,
  type ClientsReport,
  type ClientsReportQuery,
  type ClientsReportRow,
  type ClientsReportSort,
  type ClientsReportSummary,
  type PaginationQuery,
  type ProductsReport,
  type ProductsReportQuery,
  type ProductsReportRow,
  type ProductsReportSort,
  type ProductsReportSummary,
  periodBoundsUtc,
  type ReportOrder,
  type ReportPeriod,
  resolveReportPeriod,
  type SalesReport,
  type SalesReportQuery,
  type SalesReportRow,
  type SalesReportSort,
  type SalesReportSummary,
} from "@clientela/shared";
import type { PeriodBounds } from "../../db/derived-expressions";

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
};

export type ReportsClock = () => Date;

export type ReportsServiceDeps = {
  repository: ReportsRepositoryPort;
  clock: ReportsClock;
};

export type ReportsService = ReturnType<typeof createReportsService>;

type ReportQuery<Sort extends string> = PaginationQuery & {
  from?: string | undefined;
  to?: string | undefined;
  search?: string | undefined;
  sort: Sort;
  order: ReportOrder;
};

export const createReportsService = ({
  repository,
  clock,
}: ReportsServiceDeps) => {
  const resolveRequest = <Sort extends string>(
    query: ReportQuery<Sort>,
  ): { period: ReportPeriod; params: ReportQueryParams<Sort> } => {
    const todayIso = appLocalDateIso(clock().toISOString());
    const period = resolveReportPeriod(query, todayIso);

    return {
      period,
      params: {
        bounds: periodBoundsUtc(period.from, period.to),
        search: query.search,
        sort: query.sort,
        order: query.order,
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

  return { getProductsReport, getClientsReport, getSalesReport };
};

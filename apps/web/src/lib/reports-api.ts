// Client tipado dos relatórios (RF-38): chamado só no servidor Next, com o token
// do cookie de sessão. NUNCA lança e nunca vaza internals da API.

import {
  apiErrorSchema,
  type ClientsReport,
  type ClientsReportSort,
  clientsReportSchema,
  type ProductsReport,
  type ProductsReportSort,
  productsReportSchema,
  type ReportOrder,
  type SalesReport,
  type SalesReportSort,
  salesReportSchema,
} from "@clientela/shared";
import type { z } from "zod";
import type { FetchImpl } from "./submit-lead";

const HTTP_OK = 200;

const PRODUCTS_PATH = "/reports/products";
const CLIENTS_PATH = "/reports/clients";
const SALES_PATH = "/reports/sales";

const AUTHORIZATION_HEADER = "authorization";
const TRAILING_SLASHES = /\/+$/;

const GENERIC_ERROR_MESSAGE =
  "Não foi possível carregar o relatório agora. Verifique sua conexão e tente novamente.";

export type ReportsApiDeps = {
  fetchImpl: FetchImpl;
  apiUrl: string;
  token: string;
};

// `from`/`to` obrigatórios: a web sempre envia o período explícito (RF-30).
export type ReportRequest<Sort extends string> = {
  from: string;
  to: string;
  search?: string | undefined;
  sort?: Sort;
  order?: ReportOrder;
  page?: number;
  perPage?: number;
};

type ReportResult<Report> =
  | { ok: true; report: Report }
  | { ok: false; message: string };

export type GetProductsReportResult = ReportResult<ProductsReport>;
export type GetClientsReportResult = ReportResult<ClientsReport>;
export type GetSalesReportResult = ReportResult<SalesReport>;

const buildReportUrl = (
  apiUrl: string,
  path: string,
  request: ReportRequest<string>,
): string => {
  const query = new URLSearchParams({ from: request.from, to: request.to });
  if (request.search !== undefined) {
    query.set("search", request.search);
  }
  if (request.sort !== undefined) {
    query.set("sort", request.sort);
  }
  if (request.order !== undefined) {
    query.set("order", request.order);
  }
  if (request.page !== undefined) {
    query.set("page", String(request.page));
  }
  if (request.perPage !== undefined) {
    query.set("perPage", String(request.perPage));
  }
  return `${apiUrl.replace(TRAILING_SLASHES, "")}${path}?${query.toString()}`;
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
};

const extractErrorMessage = async (response: Response): Promise<string> => {
  const parsed = apiErrorSchema.safeParse(await readJson(response));
  return parsed.success ? parsed.data.error.message : GENERIC_ERROR_MESSAGE;
};

const fetchReport = async <Schema extends z.ZodType>(
  schema: Schema,
  url: string,
  { fetchImpl, token }: ReportsApiDeps,
): Promise<ReportResult<z.output<Schema>>> => {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: { [AUTHORIZATION_HEADER]: `Bearer ${token}` },
    });
  } catch {
    return { ok: false, message: GENERIC_ERROR_MESSAGE };
  }

  if (response.status !== HTTP_OK) {
    return { ok: false, message: await extractErrorMessage(response) };
  }

  const parsed = schema.safeParse(await readJson(response));
  return parsed.success
    ? { ok: true, report: parsed.data }
    : { ok: false, message: GENERIC_ERROR_MESSAGE };
};

export const getProductsReport = (
  request: ReportRequest<ProductsReportSort>,
  deps: ReportsApiDeps,
): Promise<GetProductsReportResult> =>
  fetchReport(
    productsReportSchema,
    buildReportUrl(deps.apiUrl, PRODUCTS_PATH, request),
    deps,
  );

export const getClientsReport = (
  request: ReportRequest<ClientsReportSort>,
  deps: ReportsApiDeps,
): Promise<GetClientsReportResult> =>
  fetchReport(
    clientsReportSchema,
    buildReportUrl(deps.apiUrl, CLIENTS_PATH, request),
    deps,
  );

export const getSalesReport = (
  request: ReportRequest<SalesReportSort>,
  deps: ReportsApiDeps,
): Promise<GetSalesReportResult> =>
  fetchReport(
    salesReportSchema,
    buildReportUrl(deps.apiUrl, SALES_PATH, request),
    deps,
  );

// Exportação dos relatórios em planilha (RF-16..RF-19). O navegador só fala com a
// web: a rota de download saneia os filtros, chama a API com o token e devolve o
// arquivo ou um destino de redirecionamento. I/O sempre injetado.

import {
  apiErrorSchema,
  isReportExportFilename,
  REPORT_EXPORT_TOO_LARGE_CODE,
  type ReportKind,
  reportExportFilename,
} from "@clientela/shared";
import {
  buildReportHref,
  CLIENTS_REPORT_CONFIG,
  PRODUCTS_REPORT_CONFIG,
  parseReportSearchParams,
  type ReportConfig,
  type ReportParams,
  type ReportSearchParams,
  SALES_REPORT_CONFIG,
} from "./reports-params";
import type { FetchImpl } from "./submit-lead";

const HTTP_OK = 200;
const HTTP_SEE_OTHER = 303;
const HTTP_UNAUTHORIZED = 401;
const HTTP_UNPROCESSABLE = 422;

const LOGIN_PATH = "/login";
const EXPORT_SEGMENT = "/export";
const EXPORT_ERROR_PARAM = "exportError";
const TRAILING_SLASHES = /\/+$/;
const DISPOSITION_FILENAME = /filename="([^"]*)"/;
const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const EXPORT_NOTICES = {
  "too-large":
    "A exportação passou do limite de 10.000 linhas. Reduza o período ou refine a busca.",
  unavailable: "Não foi possível gerar a planilha agora. Tente novamente.",
} as const;

type ExportErrorCode = keyof typeof EXPORT_NOTICES;

const REPORT_CONFIGS: Record<ReportKind, ReportConfig<string>> = {
  products: PRODUCTS_REPORT_CONFIG,
  clients: CLIENTS_REPORT_CONFIG,
  sales: SALES_REPORT_CONFIG,
};

export type ReportExportDeps = {
  fetchImpl: FetchImpl;
  apiUrl: string;
  token: string | undefined;
  todayIso: string;
};

export type ReportExportResult =
  | { kind: "download"; bytes: ArrayBuffer; filename: string }
  // Sempre relativo: atrás do proxy, o host da requisição é o interno.
  | { kind: "redirect"; location: string };

/** Rota de download da web com os filtros atuais, sem paginação. */
export function reportExportHref<Sort extends string>(
  config: ReportConfig<Sort>,
  params: ReportParams<Sort>,
): string {
  return buildReportHref(
    { ...config, path: `${config.path}${EXPORT_SEGMENT}` },
    params,
  );
}

const isExportErrorCode = (value: string): value is ExportErrorCode =>
  Object.hasOwn(EXPORT_NOTICES, value);

export function reportExportNotice(
  searchParams: ReportSearchParams,
): string | null {
  const code = searchParams[EXPORT_ERROR_PARAM];
  return typeof code === "string" && isExportErrorCode(code)
    ? EXPORT_NOTICES[code]
    : null;
}

// Mesmo formato que a página recebe do Next: repetido vira lista, para o
// saneamento tratar igual (ausente), nunca "vale o último".
const toReportSearchParams = (query: URLSearchParams): ReportSearchParams =>
  Object.fromEntries(
    [...new Set(query.keys())].map((key) => {
      const values = query.getAll(key);
      return [key, values.length === 1 ? values[0] : values];
    }),
  );

const buildExportUrl = (
  apiUrl: string,
  kind: ReportKind,
  { from, to, search, sort, order }: ReportParams<string>,
): string => {
  const query = new URLSearchParams({ from, to });
  if (search !== undefined) {
    query.set("search", search);
  }
  query.set("sort", sort);
  query.set("order", order);
  const base = apiUrl.replace(TRAILING_SLASHES, "");
  return `${base}/reports/${kind}${EXPORT_SEGMENT}?${query.toString()}`;
};

const isTooLarge = async (response: Response): Promise<boolean> => {
  if (response.status !== HTTP_UNPROCESSABLE) {
    return false;
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return false;
  }
  const parsed = apiErrorSchema.safeParse(payload);
  return (
    parsed.success && parsed.data.error.code === REPORT_EXPORT_TOO_LARGE_CODE
  );
};

export async function handleReportExport(
  kind: ReportKind,
  request: Pick<Request, "url">,
  { fetchImpl, apiUrl, token, todayIso }: ReportExportDeps,
): Promise<ReportExportResult> {
  const toLogin: ReportExportResult = {
    kind: "redirect",
    location: LOGIN_PATH,
  };
  if (!token) {
    return toLogin;
  }

  const config = REPORT_CONFIGS[kind];
  const params = parseReportSearchParams(
    config,
    toReportSearchParams(new URL(request.url).searchParams),
    todayIso,
  );
  const backWithError = (code: ExportErrorCode): ReportExportResult => ({
    kind: "redirect",
    location: `${buildReportHref(config, params)}&${EXPORT_ERROR_PARAM}=${code}`,
  });

  try {
    const response = await fetchImpl(buildExportUrl(apiUrl, kind, params), {
      method: "GET",
      headers: { authorization: `Bearer ${token}` },
    });
    if (response.status === HTTP_UNAUTHORIZED) {
      return toLogin;
    }
    if (await isTooLarge(response)) {
      return backWithError("too-large");
    }
    const contentType = response.headers.get("content-type");
    if (
      response.status !== HTTP_OK ||
      !contentType?.startsWith(XLSX_CONTENT_TYPE)
    ) {
      return backWithError("unavailable");
    }

    const bytes = await response.arrayBuffer();
    const received = response.headers
      .get("content-disposition")
      ?.match(DISPOSITION_FILENAME)?.[1];
    const filename =
      received !== undefined && isReportExportFilename(received)
        ? received
        : reportExportFilename(kind, params);
    return { kind: "download", bytes, filename };
  } catch {
    // Falha de rede ou corpo interrompido: a consultora vê o aviso na tela.
    return backWithError("unavailable");
  }
}

/** Nenhum cabeçalho da API é repassado: todos são montados aqui. */
export function reportExportResponse(result: ReportExportResult): Response {
  if (result.kind === "redirect") {
    return new Response(null, {
      status: HTTP_SEE_OTHER,
      headers: { Location: result.location },
    });
  }
  return new Response(result.bytes, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

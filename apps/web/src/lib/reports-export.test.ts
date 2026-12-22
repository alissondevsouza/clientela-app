import {
  REPORT_EXPORT_TOO_LARGE_CODE,
  type ReportKind,
  reportKindValues,
} from "@clientela/shared";
import { describe, expect, it } from "vitest";
import {
  handleReportExport,
  type ReportExportDeps,
  reportExportHref,
  reportExportNotice,
  reportExportResponse,
} from "./reports-export";
import {
  buildReportHref,
  PRODUCTS_REPORT_CONFIG,
  parseReportSearchParams,
  SALES_REPORT_CONFIG,
} from "./reports-params";
import type { FetchImpl } from "./submit-lead";

const TODAY = "2026-12-22";
const API_URL = "http://api:3001/";
const TOKEN = "session-token-abc";
const XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const BYTES = new Uint8Array([80, 75, 3, 4, 0, 255]);
const DEFAULT_PERIOD = "from=2026-12-01&to=2026-12-22";
const TOO_LARGE_NOTICE =
  "A exportação passou do limite de 10.000 linhas. Reduza o período ou refine a busca.";
const UNAVAILABLE_NOTICE =
  "Não foi possível gerar a planilha agora. Tente novamente.";

const request = (query = "") => ({
  url: `http://0.0.0.0:3000/crm/reports/products/export${query}`,
});

const xlsxResponse = (headers: Record<string, string> = {}) =>
  new Response(BYTES, {
    status: 200,
    headers: {
      "content-type": XLSX,
      "content-disposition":
        'attachment; filename="relatorio-produtos_2026-11-01_a_2026-11-30.xlsx"',
      ...headers,
    },
  });

const errorResponse = (status: number, code: string) =>
  new Response(
    JSON.stringify({ error: { code, message: "detalhe interno" } }),
    {
      status,
      headers: { "content-type": "application/json" },
    },
  );

const fakeDeps = (
  respond: () => Response = () => xlsxResponse(),
  overrides: Partial<ReportExportDeps> = {},
) => {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const fetchImpl: FetchImpl = async (input, init) => {
    calls.push({ url: String(input), init });
    return respond();
  };
  const deps: ReportExportDeps = {
    fetchImpl,
    apiUrl: API_URL,
    token: TOKEN,
    todayIso: TODAY,
    ...overrides,
  };
  return { deps, calls };
};

const redirectOf = async (
  deps: ReportExportDeps,
  kind: ReportKind = "products",
  query = "",
): Promise<string> => {
  const result = await handleReportExport(kind, request(query), deps);
  if (result.kind !== "redirect") {
    throw new Error("esperava redirecionamento");
  }
  expect(result.location.startsWith("/")).toBe(true);
  expect(result.location.startsWith("//")).toBe(false);
  return result.location;
};

describe("reportExportHref", () => {
  it("preserva os filtros atuais e descarta a página", () => {
    const params = parseReportSearchParams(
      SALES_REPORT_CONFIG,
      {
        from: "2026-11-01",
        to: "2026-11-30",
        search: "Ana & Bia",
        sort: "totalCents",
        order: "asc",
        page: "3",
      },
      TODAY,
    );

    expect(reportExportHref(SALES_REPORT_CONFIG, params)).toBe(
      "/crm/reports/sales/export?from=2026-11-01&to=2026-11-30&search=Ana+%26+Bia&sort=totalCents&order=asc",
    );
  });
});

describe("handleReportExport — chamada à API", () => {
  it.each(reportKindValues)(
    "usa o endpoint de %s com os defaults da tela e o token",
    async (kind) => {
      const defaultSort = {
        products: "qty",
        clients: "soldCents",
        sales: "soldAt",
      }[kind];
      const { deps, calls } = fakeDeps();

      await handleReportExport(kind, request(), deps);

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(
        `http://api:3001/reports/${kind}/export?${DEFAULT_PERIOD}&sort=${defaultSort}&order=desc`,
      );
      expect(new Headers(calls[0]?.init?.headers).get("authorization")).toBe(
        `Bearer ${TOKEN}`,
      );
    },
  );

  it("repassa filtros válidos e nunca a página", async () => {
    const { deps, calls } = fakeDeps();

    await handleReportExport(
      "products",
      request(
        "?from=2026-11-01&to=2026-11-30&search=%20batom%20&sort=name&order=asc&page=4&perPage=2",
      ),
      deps,
    );

    expect(calls[0]?.url).toBe(
      "http://api:3001/reports/products/export?from=2026-11-01&to=2026-11-30&search=batom&sort=name&order=asc",
    );
  });

  it("saneia valores inválidos para os defaults", async () => {
    const { deps, calls } = fakeDeps();

    await handleReportExport(
      "products",
      request(
        `?from=ontem&to=2010-01-01&sort=soldAt&order=cima&search=${"a".repeat(101)}&exportError=too-large`,
      ),
      deps,
    );

    expect(calls[0]?.url).toBe(
      `http://api:3001/reports/products/export?${DEFAULT_PERIOD}&sort=qty&order=desc`,
    );
  });

  it("trata parâmetro repetido como a tela, sem valer o último", async () => {
    const { deps, calls } = fakeDeps();
    const onScreen = parseReportSearchParams(
      PRODUCTS_REPORT_CONFIG,
      {
        from: ["2026-10-01", "2026-11-01"],
        search: ["a", "b"],
        sort: ["name", "soldCents"],
        order: ["asc", "asc"],
      },
      TODAY,
    );

    await handleReportExport(
      "products",
      request(
        "?from=2026-10-01&from=2026-11-01&search=a&search=b&sort=name&sort=soldCents&order=asc&order=asc",
      ),
      deps,
    );

    expect(calls[0]?.url).toBe(
      `http://api:3001/reports/products/export?from=${onScreen.from}&to=${onScreen.to}&sort=${onScreen.sort}&order=${onScreen.order}`,
    );
    expect(onScreen.sort).toBe("qty");
  });
});

describe("handleReportExport — repasse", () => {
  it("devolve os bytes e só os três cabeçalhos definidos", async () => {
    const { deps } = fakeDeps(() =>
      xlsxResponse({ "set-cookie": "a=b", "x-internal": "segredo" }),
    );

    const response = reportExportResponse(
      await handleReportExport("products", request(), deps),
    );

    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(BYTES);
    expect(Object.fromEntries(response.headers)).toEqual({
      "content-type": XLSX,
      "content-disposition":
        'attachment; filename="relatorio-produtos_2026-11-01_a_2026-11-30.xlsx"',
      "cache-control": "no-store",
    });
  });

  it.each([
    'attachment; filename="../../segredo.exe"',
    "attachment",
    'attachment; filename="relatorio-produtos_Ana.xlsx"',
  ])("recalcula o nome quando a API manda %s", async (disposition) => {
    const { deps } = fakeDeps(() =>
      xlsxResponse({ "content-disposition": disposition }),
    );

    const result = await handleReportExport("sales", request(), deps);

    expect(result).toMatchObject({
      kind: "download",
      filename: "relatorio-vendas_2026-12-01_a_2026-12-22.xlsx",
    });
  });
});

describe("handleReportExport — falhas", () => {
  const filters = "?from=2026-11-01&to=2026-11-30&search=ana&page=2";
  const back = (code: string) =>
    `/crm/reports/products?from=2026-11-01&to=2026-11-30&search=ana&sort=qty&order=desc&exportError=${code}`;

  it.each([undefined, ""])(
    "sem sessão (%j) vai ao login sem chamar a API",
    async (token) => {
      const { deps, calls } = fakeDeps(undefined, { token });

      expect(await redirectOf(deps, "products", filters)).toBe("/login");
      expect(calls).toHaveLength(0);
    },
  );

  it("vai ao login quando a API responde 401", async () => {
    const { deps } = fakeDeps(() => errorResponse(401, "UNAUTHORIZED"));

    expect(await redirectOf(deps, "products", filters)).toBe("/login");
  });

  it("volta à tela com o aviso de limite", async () => {
    const { deps } = fakeDeps(() =>
      errorResponse(422, REPORT_EXPORT_TOO_LARGE_CODE),
    );

    expect(await redirectOf(deps, "products", filters)).toBe(back("too-large"));
  });

  it.each([
    ["422 de outro código", () => errorResponse(422, "VALIDATION_ERROR")],
    ["422 sem JSON", () => new Response("<html>", { status: 422 })],
    ["500", () => errorResponse(500, "INTERNAL_ERROR")],
    ["404", () => errorResponse(404, "NOT_FOUND")],
    ["200 que não é planilha", () => new Response("<html>", { status: 200 })],
  ])("volta à tela com indisponibilidade: %s", async (_label, respond) => {
    const { deps } = fakeDeps(respond);

    expect(await redirectOf(deps, "products", filters)).toBe(
      back("unavailable"),
    );
  });

  it("trata falha de rede como indisponibilidade", async () => {
    const { deps } = fakeDeps(() => {
      throw new TypeError("fetch failed");
    });

    expect(await redirectOf(deps, "products", filters)).toBe(
      back("unavailable"),
    );
  });

  it("trata falha ao ler o corpo como indisponibilidade", async () => {
    const { deps } = fakeDeps(
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.error(new Error("conexão interrompida"));
            },
          }),
          { status: 200, headers: { "content-type": XLSX } },
        ),
    );

    expect(await redirectOf(deps, "products", filters)).toBe(
      back("unavailable"),
    );
  });

  it("responde 303 com Location relativo", async () => {
    const { deps } = fakeDeps(() => errorResponse(500, "INTERNAL_ERROR"));

    const response = reportExportResponse(
      await handleReportExport("products", request(filters), deps),
    );

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(back("unavailable"));
    expect(await response.text()).toBe("");
  });
});

describe("reportExportNotice", () => {
  it.each([
    ["too-large", TOO_LARGE_NOTICE],
    ["unavailable", UNAVAILABLE_NOTICE],
  ])("mostra o aviso de %s", (exportError, text) => {
    expect(reportExportNotice({ exportError })).toBe(text);
  });

  it.each([undefined, "", "outro", "toString", ["too-large", "too-large"]])(
    "ignora o valor %j",
    (exportError) => {
      expect(reportExportNotice({ exportError })).toBeNull();
    },
  );

  it("não é propagado pelos links da tela", () => {
    const params = parseReportSearchParams(
      PRODUCTS_REPORT_CONFIG,
      { exportError: "too-large" },
      TODAY,
    );

    expect(buildReportHref(PRODUCTS_REPORT_CONFIG, params)).not.toContain(
      "exportError",
    );
    expect(reportExportHref(PRODUCTS_REPORT_CONFIG, params)).not.toContain(
      "exportError",
    );
  });
});

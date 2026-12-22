import type {
  ClientsReport,
  ProductsReport,
  SalesReport,
} from "@clientela/shared";
import { describe, expect, it } from "vitest";
import {
  getClientsReport,
  getProductsReport,
  getSalesReport,
  type ReportsApiDeps,
} from "./reports-api";
import type { FetchImpl } from "./submit-lead";

const API_URL = "http://localhost:3001/";
const TOKEN = "session-token-abc";
const REQUEST = { from: "2026-12-01", to: "2026-12-22" };

const envelope = {
  period: REQUEST,
  data: [],
  page: 1,
  perPage: 20,
  total: 0,
};

const productsReport: ProductsReport = {
  ...envelope,
  summary: {
    productsCount: 0,
    qty: 0,
    soldCents: 0,
    profitCents: 0,
    marginBps: null,
  },
};

const clientsReport: ClientsReport = {
  ...envelope,
  summary: {
    clientsCount: 0,
    salesCount: 0,
    soldCents: 0,
    avgTicketCents: null,
    unlinked: { salesCount: 1, soldCents: 500 },
  },
};

const salesReport: SalesReport = {
  ...envelope,
  summary: {
    salesCount: 0,
    soldCents: 0,
    profitCents: 0,
    avgTicketCents: null,
    marginBps: null,
  },
};

const fakeFetch = (status: number, body: unknown) => {
  const calls: { url: string; init: Parameters<FetchImpl>[1] }[] = [];
  const fetchImpl: FetchImpl = async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, fetchImpl };
};

const deps = (fetchImpl: FetchImpl): ReportsApiDeps => ({
  fetchImpl,
  apiUrl: API_URL,
  token: TOKEN,
});

describe("reports-api", () => {
  it.each([
    ["products", getProductsReport, productsReport],
    ["clients", getClientsReport, clientsReport],
    ["sales", getSalesReport, salesReport],
  ] as const)(
    "GET /reports/%s com Bearer e período",
    async (path, get, body) => {
      const { calls, fetchImpl } = fakeFetch(200, body);

      const result = await get(REQUEST, deps(fetchImpl));

      expect(result).toEqual({ ok: true, report: body });
      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(
        `http://localhost:3001/reports/${path}?from=2026-12-01&to=2026-12-22`,
      );
      expect(calls[0]?.init).toMatchObject({
        method: "GET",
        headers: { authorization: `Bearer ${TOKEN}` },
      });
    },
  );

  it("envia busca, ordenação e paginação codificadas", async () => {
    const { calls, fetchImpl } = fakeFetch(200, productsReport);

    await getProductsReport(
      {
        ...REQUEST,
        search: "100% & cia",
        sort: "marginBps",
        order: "asc",
        page: 2,
        perPage: 50,
      },
      deps(fetchImpl),
    );

    const url = new URL(calls[0]?.url ?? "");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ...REQUEST,
      search: "100% & cia",
      sort: "marginBps",
      order: "asc",
      page: "2",
      perPage: "50",
    });
  });

  it("repassa a mensagem do envelope de erro da API", async () => {
    const { fetchImpl } = fakeFetch(422, {
      error: { code: "VALIDATION", message: "Ordenação inválida" },
    });

    expect(await getSalesReport(REQUEST, deps(fetchImpl))).toEqual({
      ok: false,
      message: "Ordenação inválida",
    });
  });

  it.each([
    ["erro fora do envelope", 500, { stack: "SELECT * FROM sales" }],
    ["resposta 200 fora do contrato", 200, { data: "x" }],
  ])("%s vira mensagem genérica", async (_name, status, body) => {
    const { fetchImpl } = fakeFetch(status, body);

    const result = await getClientsReport(REQUEST, deps(fetchImpl));

    expect(result).toMatchObject({ ok: false });
    expect(result).toHaveProperty(
      "message",
      expect.stringContaining("Não foi possível carregar o relatório"),
    );
    expect(JSON.stringify(result)).not.toContain("SELECT");
  });

  it("falha de rede não lança", async () => {
    const fetchImpl: FetchImpl = async () => {
      throw new Error("ECONNREFUSED 10.0.0.1");
    };

    const result = await getProductsReport(REQUEST, deps(fetchImpl));

    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).not.toContain("ECONNREFUSED");
  });
});

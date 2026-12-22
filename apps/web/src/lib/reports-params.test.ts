import { describe, expect, it } from "vitest";
import {
  buildReportHref,
  CLIENTS_REPORT_CONFIG,
  PRODUCTS_REPORT_CONFIG,
  parseReportSearchParams,
  type ReportParams,
  type ReportSearchParams,
  reportEmptySearchText,
  reportPagination,
  reportPeriodShortcuts,
  reportResultCountText,
  reportSortHeaderLink,
  reportViewState,
  SALES_REPORT_CONFIG,
} from "./reports-params";

const TODAY = "2026-12-22";
const config = PRODUCTS_REPORT_CONFIG;

const parse = (searchParams: ReportSearchParams, today = TODAY) =>
  parseReportSearchParams(config, searchParams, today);

const baseParams: ReportParams<"qty" | "soldCents" | "name"> = {
  from: "2026-12-01",
  to: TODAY,
  search: "batom",
  sort: "qty",
  order: "desc",
  page: 3,
};

const queryOf = (href: string): Record<string, string> =>
  Object.fromEntries(new URL(href, "http://x").searchParams);

describe("parseReportSearchParams (RF-30)", () => {
  it("sem parâmetros usa o mês corrente e os defaults", () => {
    expect(parse({})).toEqual({
      from: "2026-12-01",
      to: TODAY,
      search: undefined,
      sort: "qty",
      order: "desc",
      page: 1,
    });
  });

  it("cada relatório tem seu sort default", () => {
    expect(parseReportSearchParams(CLIENTS_REPORT_CONFIG, {}, TODAY).sort).toBe(
      "soldCents",
    );
    expect(parseReportSearchParams(SALES_REPORT_CONFIG, {}, TODAY).sort).toBe(
      "soldAt",
    );
  });

  it("mantém valores válidos e apara a busca", () => {
    expect(
      parse({
        from: "2026-01-05",
        to: "2026-02-10",
        search: "  batom  ",
        sort: "name",
        order: "asc",
        page: "2",
      }),
    ).toEqual({
      from: "2026-01-05",
      to: "2026-02-10",
      search: "batom",
      sort: "name",
      order: "asc",
      page: 2,
    });
  });

  it.each([
    { from: "22/12/2026" },
    { from: "2014-12-31" },
    { to: "2100-01-01" },
    { to: "2026-02-30" },
    { sort: "soldAt" },
    { order: "up" },
    { page: "0" },
    { page: "-1" },
    { page: "1.5" },
    { page: "abc" },
    { search: "   " },
    { search: "a".repeat(101) },
    { search: "\u0000" },
    { search: "bat\u0000om" },
  ])("descarta valor inválido %o", (searchParams) => {
    expect(parse(searchParams)).toEqual(parse({}));
  });

  it("parâmetro repetido (array) é ignorado", () => {
    const repeated = ["2026-01-01", "2026-02-01"];
    expect(
      parse({
        from: repeated,
        to: repeated,
        search: ["a", "b"],
        sort: ["name", "qty"],
        order: ["asc", "asc"],
        page: ["2", "3"],
      }),
    ).toEqual(parse({}));
  });

  it("só from ⇒ até hoje", () => {
    expect(parse({ from: "2026-03-10" })).toMatchObject({
      from: "2026-03-10",
      to: TODAY,
    });
  });

  it("só to ⇒ desde 2015-01-01", () => {
    expect(parse({ to: "2026-03-10" })).toMatchObject({
      from: "2015-01-01",
      to: "2026-03-10",
    });
  });

  it("from > to ⇒ troca", () => {
    expect(parse({ from: "2026-05-01", to: "2026-04-01" })).toMatchObject({
      from: "2026-04-01",
      to: "2026-05-01",
    });
  });

  it("from futuro sem to ⇒ completa com hoje e troca", () => {
    expect(parse({ from: "2027-02-01" })).toMatchObject({
      from: TODAY,
      to: "2027-02-01",
    });
  });
});

describe("buildReportHref (RF-31/RF-32)", () => {
  it("trocar um filtro zera a página e preserva o restante", () => {
    const href = buildReportHref(config, baseParams, { from: "2026-11-01" });
    expect(href.startsWith("/crm/reports/products?")).toBe(true);
    expect(queryOf(href)).toEqual({
      from: "2026-11-01",
      to: TODAY,
      search: "batom",
      sort: "qty",
      order: "desc",
    });
  });

  it("paginar preserva os filtros", () => {
    expect(
      queryOf(buildReportHref(config, baseParams, { page: 4 })),
    ).toMatchObject({ page: "4", search: "batom", from: "2026-12-01" });
  });

  it("search undefined remove a busca", () => {
    expect(
      queryOf(buildReportHref(config, baseParams, { search: undefined })),
    ).not.toHaveProperty("search");
  });
});

describe("reportPeriodShortcuts (RF-31)", () => {
  const shortcuts = (today: string, from = "2020-01-05", to = "2020-01-06") =>
    reportPeriodShortcuts(config, { ...baseParams, from, to }, today);

  const rangesOf = (today: string) =>
    shortcuts(today).map(({ label, from, to }) => [label, from, to]);

  it("gera os períodos exatos para H = 2026-12-22", () => {
    expect(rangesOf(TODAY)).toEqual([
      ["Este mês", "2026-12-01", "2026-12-22"],
      ["Mês passado", "2026-11-01", "2026-11-30"],
      ["Este ano", "2026-01-01", "2026-12-22"],
      ["Últimos 12 meses", "2025-12-23", "2026-12-22"],
      ["Tudo", "2015-01-01", "2026-12-22"],
    ]);
  });

  it("mês passado em janeiro é dezembro do ano anterior", () => {
    expect(rangesOf("2027-01-15")[1]).toEqual([
      "Mês passado",
      "2026-12-01",
      "2026-12-31",
    ]);
  });

  it("últimos 12 meses em 29/02 parte de 28/02 do ano anterior", () => {
    expect(rangesOf("2028-02-29")[3]).toEqual([
      "Últimos 12 meses",
      "2027-03-01",
      "2028-02-29",
    ]);
  });

  it("marca só o atalho igual ao período ativo", () => {
    const active = shortcuts(TODAY, "2026-11-01", "2026-11-30").filter(
      (item) => item.active,
    );
    expect(active.map((item) => item.key)).toEqual(["lastMonth"]);
  });

  it("em janeiro, 'Este mês' vence 'Este ano'", () => {
    const active = shortcuts("2027-01-15", "2027-01-01", "2027-01-15").filter(
      (item) => item.active,
    );
    expect(active.map((item) => item.key)).toEqual(["thisMonth"]);
  });

  it("período personalizado não marca nenhum", () => {
    expect(shortcuts(TODAY).some((item) => item.active)).toBe(false);
  });

  it("o href zera a página e preserva busca e ordenação", () => {
    const all = shortcuts(TODAY)[4];
    expect(queryOf(all?.href ?? "")).toEqual({
      from: "2015-01-01",
      to: TODAY,
      search: "batom",
      sort: "qty",
      order: "desc",
    });
  });
});

describe("reportSortHeaderLink (RF-32)", () => {
  it("coluna ativa inverte o sentido e informa aria-sort", () => {
    const desc = reportSortHeaderLink(config, baseParams, {
      sort: "qty",
      kind: "number",
    });
    expect(desc).toMatchObject({ active: true, ariaSort: "descending" });
    expect(queryOf(desc.href)).toMatchObject({ sort: "qty", order: "asc" });

    const asc = reportSortHeaderLink(
      config,
      { ...baseParams, order: "asc" },
      { sort: "qty", kind: "number" },
    );
    expect(asc).toMatchObject({ active: true, ariaSort: "ascending" });
    expect(queryOf(asc.href)).toMatchObject({ order: "desc" });
  });

  it.each([
    ["text", "asc"],
    ["number", "desc"],
    ["date", "desc"],
  ] as const)("coluna inativa do tipo %s começa em %s", (kind, order) => {
    const link = reportSortHeaderLink(config, baseParams, {
      sort: "name",
      kind,
    });
    expect(link).toMatchObject({ active: false, ariaSort: undefined });
    expect(queryOf(link.href)).toEqual({
      from: "2026-12-01",
      to: TODAY,
      search: "batom",
      sort: "name",
      order,
    });
  });
});

describe("reportViewState (RF-37)", () => {
  const state = (total: number, page: number, search?: string) =>
    reportViewState({ total, page, perPage: 20, search });

  it("vazio do período", () => {
    expect(state(0, 1)).toEqual({ kind: "empty-period" });
    expect(state(0, 5)).toEqual({ kind: "empty-period" });
  });

  it("vazio da busca", () => {
    expect(state(0, 1, "xyz")).toEqual({
      kind: "empty-search",
      search: "xyz",
    });
  });

  it("página além da última redireciona preservando os filtros", () => {
    const result = state(41, 9, "batom");
    expect(result).toEqual({ kind: "redirect", lastPage: 3 });
    expect(
      queryOf(buildReportHref(config, baseParams, { page: 3 })),
    ).toMatchObject({ page: "3", search: "batom", sort: "qty" });
  });

  it("página na faixa mostra o conteúdo, inclusive a última", () => {
    expect(state(40, 2)).toEqual({ kind: "content" });
    expect(state(41, 3)).toEqual({ kind: "content" });
  });
});

describe("textos e paginação (RF-33/RF-37)", () => {
  it("cada relatório tem texto de vazio próprio", () => {
    expect(
      [PRODUCTS_REPORT_CONFIG, CLIENTS_REPORT_CONFIG, SALES_REPORT_CONFIG].map(
        (item) => item.emptyPeriodText,
      ),
    ).toEqual([
      "Nenhum produto vendido neste período",
      "Nenhuma cliente com compra neste período",
      "Nenhuma venda neste período",
    ]);
  });

  it("texto do vazio de busca cita o termo", () => {
    expect(reportEmptySearchText("xyz")).toBe("Nenhum resultado para “xyz”");
  });

  it("contagem no singular e no plural", () => {
    expect(reportResultCountText(PRODUCTS_REPORT_CONFIG, 1)).toBe("1 produto");
    expect(reportResultCountText(CLIENTS_REPORT_CONFIG, 2)).toBe("2 clientes");
    expect(reportResultCountText(SALES_REPORT_CONFIG, 0)).toBe("0 vendas");
  });

  it("página do meio tem anterior e próxima", () => {
    const pagination = reportPagination(
      config,
      { ...baseParams, page: 2 },
      { total: 41, perPage: 20 },
    );
    expect(pagination.pageText).toBe("Página 2 de 3");
    expect(queryOf(pagination.previousHref ?? "")).not.toHaveProperty("page");
    expect(queryOf(pagination.nextHref ?? "")).toMatchObject({ page: "3" });
  });

  it("página única não tem anterior nem próxima", () => {
    expect(
      reportPagination(
        config,
        { ...baseParams, page: 1 },
        { total: 5, perPage: 20 },
      ),
    ).toEqual({
      pageText: "Página 1 de 1",
      previousHref: null,
      nextHref: null,
    });
  });
});

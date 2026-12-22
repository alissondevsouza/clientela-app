import { describe, expect, it } from "vitest";
import {
  clientsReportExportQuerySchema,
  clientsReportQuerySchema,
  clientsReportSortValues,
  isReportExportFilename,
  productsReportExportQuerySchema,
  productsReportQuerySchema,
  productsReportSortValues,
  REPORT_EXPORT_MAX_ROWS,
  REPORT_EXPORT_TOO_LARGE_CODE,
  reportExportFilename,
  reportKindValues,
  resolveReportPeriod,
  salesReportExportQuerySchema,
  salesReportQuerySchema,
  salesReportSortValues,
} from "./reports";

const reports = [
  {
    name: "produtos",
    schema: productsReportQuerySchema,
    exportSchema: productsReportExportQuerySchema,
    sortValues: productsReportSortValues,
    defaultSort: "qty",
    foreignSort: "clientName",
  },
  {
    name: "clientes",
    schema: clientsReportQuerySchema,
    exportSchema: clientsReportExportQuerySchema,
    sortValues: clientsReportSortValues,
    defaultSort: "soldCents",
    foreignSort: "qty",
  },
  {
    name: "vendas",
    schema: salesReportQuerySchema,
    exportSchema: salesReportExportQuerySchema,
    sortValues: salesReportSortValues,
    defaultSort: "soldAt",
    foreignSort: "lastSoldAt",
  },
] as const;

describe.each(reports)("query do relatório de $name", (report) => {
  const messagesOf = (input: unknown): string[] => {
    const result = report.schema.safeParse(input);
    return result.success
      ? []
      : result.error.issues.map((issue) => issue.message);
  };

  it("aceita query vazia com os defaults", () => {
    expect(report.schema.parse({})).toEqual({
      sort: report.defaultSort,
      order: "desc",
      page: 1,
      perPage: 20,
    });
  });

  it("aceita todos os sorts próprios e os dois sentidos", () => {
    for (const sort of report.sortValues) {
      for (const order of ["asc", "desc"]) {
        expect(report.schema.parse({ sort, order })).toMatchObject({
          sort,
          order,
        });
      }
    }
  });

  it("rejeita sort de outro relatório e order fora do enum", () => {
    expect(messagesOf({ sort: report.foreignSort })).toEqual([
      "Ordenação inválida",
    ]);
    expect(messagesOf({ order: "up" })).toEqual([
      "Direção de ordenação inválida",
    ]);
  });

  it("rejeita data mal formatada ou inexistente", () => {
    expect(messagesOf({ from: "22/12/2026" })).toEqual([
      "Informe a data inicial (data válida)",
    ]);
    expect(messagesOf({ to: "2026-02-30" })).toEqual([
      "Informe a data final (data válida)",
    ]);
  });

  it("aceita os limites da faixa e rejeita fora dela", () => {
    expect(
      report.schema.safeParse({ from: "2015-01-01", to: "2099-12-31" }).success,
    ).toBe(true);
    expect(messagesOf({ from: "2014-12-31" })).toEqual([
      "A data inicial deve estar entre 01/01/2015 e 31/12/2099",
    ]);
    expect(messagesOf({ to: "2100-01-01" })).toEqual([
      "A data final deve estar entre 01/01/2015 e 31/12/2099",
    ]);
  });

  it("rejeita from depois de to e aceita período de um dia", () => {
    expect(messagesOf({ from: "2026-12-22", to: "2026-12-21" })).toEqual([
      "A data inicial não pode ser depois da data final",
    ]);
    expect(
      report.schema.safeParse({ from: "2026-12-22", to: "2026-12-22" }).success,
    ).toBe(true);
  });

  it("apara a busca e trata vazio como ausente", () => {
    expect(report.schema.parse({ search: "  batom  " }).search).toBe("batom");
    expect(report.schema.parse({ search: "   " }).search).toBeUndefined();
    expect(report.schema.parse({ search: "" }).search).toBeUndefined();
  });

  it("limita a busca a 100 caracteres depois de aparar", () => {
    const limit = "a".repeat(100);
    expect(report.schema.parse({ search: `  ${limit}  ` }).search).toBe(limit);
    expect(messagesOf({ search: "a".repeat(101) })).toEqual([
      "A busca deve ter no máximo 100 caracteres",
    ]);
  });

  it.each(["\u0000", "bat\u0000om", "bat\nom", "\u007f"])(
    "rejeita caractere de controle na busca %j",
    (search) => {
      expect(messagesOf({ search })).toEqual([
        "A busca contém caracteres inválidos",
      ]);
    },
  );

  it("aceita acentos e emoji na busca", () => {
    const search = "máscara ✨💄";
    expect(report.schema.parse({ search }).search).toBe(search);
  });

  it("aplica as regras de paginação", () => {
    expect(report.schema.parse({ page: "2", perPage: "100" })).toMatchObject({
      page: 2,
      perPage: 100,
    });
    expect(messagesOf({ perPage: "101" })).toEqual([
      "O limite por página deve ser no máximo 100",
    ]);
    expect(messagesOf({ page: "0" })).toEqual([
      "A página deve ser no mínimo 1",
    ]);
  });

  it.each([
    ["from", "Informe a data inicial (data válida)"],
    ["to", "Informe a data final (data válida)"],
    ["search", "Informe um único texto de busca"],
    ["sort", "Ordenação inválida"],
    ["order", "Direção de ordenação inválida"],
    ["page", "A página deve ser um número inteiro"],
    ["perPage", "O limite por página deve ser um número inteiro"],
  ])("responde em pt-BR a %s repetido na URL", (key, message) => {
    expect(messagesOf({ [key]: ["a", "b"] })).toEqual([message]);
  });
});

describe.each(reports)("query da exportação de $name", (report) => {
  const issuesOf = (schema: typeof report.exportSchema, input: unknown) => {
    const result = schema.safeParse(input);
    return result.success
      ? []
      : result.error.issues.map(({ path, message }) => ({ path, message }));
  };

  it("aceita query vazia com os defaults do relatório, sem paginação", () => {
    expect(report.exportSchema.parse({})).toEqual({
      sort: report.defaultSort,
      order: "desc",
    });
  });

  it("interpreta os filtros como o relatório", () => {
    const input = {
      from: "2026-12-01",
      to: "2026-12-22",
      search: "  batom  ",
      sort: report.sortValues[1],
      order: "asc",
    };
    const { page, perPage, ...filters } = report.schema.parse(input);
    expect(report.exportSchema.parse(input)).toEqual(filters);
  });

  it.each([
    { from: "22/12/2026" },
    { to: "2026-02-30" },
    { from: "2014-12-31" },
    { to: "2100-01-01" },
    { from: "2026-12-22", to: "2026-12-21" },
    { sort: report.foreignSort },
    { order: "up" },
    { search: "a".repeat(101) },
    { search: "bat\nom" },
    { from: ["a", "b"] },
    { to: ["a", "b"] },
    { search: ["a", "b"] },
    { sort: ["a", "b"] },
    { order: ["a", "b"] },
  ])("rejeita como o relatório: %j", (input) => {
    const reportResult = report.schema.safeParse(input);
    const expected = reportResult.error?.issues.map(({ path, message }) => ({
      path,
      message,
    }));
    expect(expected).toHaveLength(1);
    expect(issuesOf(report.exportSchema, input)).toEqual(expected);
  });

  it.each([
    { page: "2", perPage: "100" },
    { page: "0", perPage: "101" },
    { page: "abc" },
    { page: ["1", "2"], perPage: ["a", "b"] },
  ])("ignora paginação sem erro: %j", (input) => {
    expect(report.exportSchema.parse(input)).toEqual({
      sort: report.defaultSort,
      order: "desc",
    });
  });
});

describe("contrato da exportação", () => {
  const period = { from: "2026-12-01", to: "2026-12-22" };

  it.each([
    ["products", "relatorio-produtos_2026-12-01_a_2026-12-22.xlsx"],
    ["clients", "relatorio-clientes_2026-12-01_a_2026-12-22.xlsx"],
    ["sales", "relatorio-vendas_2026-12-01_a_2026-12-22.xlsx"],
  ] as const)("nomeia o arquivo de %s", (kind, filename) => {
    expect(reportExportFilename(kind, period)).toBe(filename);
  });

  it("gera nomes ASCII restritos e reconhecidos pelo validador", () => {
    for (const kind of reportKindValues) {
      const filename = reportExportFilename(kind, period);
      expect(filename).toMatch(/^[a-z0-9_.-]+$/);
      expect(isReportExportFilename(filename)).toBe(true);
    }
  });

  it.each([
    "",
    "relatorio-estoque_2026-12-01_a_2026-12-22.xlsx",
    "relatorio-vendas_2026-12-01.xlsx",
    "relatorio-vendas_2026-12-01_a_2026-12-22.xlsm",
    "relatorio-vendas_2026-12-01_a_2026-12-22.xlsx.exe",
    "../relatorio-vendas_2026-12-01_a_2026-12-22.xlsx",
    "relatorio-vendas_maria_2026-12-01_a_2026-12-22.xlsx",
    'relatorio-vendas_2026-12-01_a_2026-12-22.xlsx"; x="y',
    "relatorio-vendas_2026-12-01_a_2026-12-22.xlsx\n",
  ])("não reconhece o nome %j", (filename) => {
    expect(isReportExportFilename(filename)).toBe(false);
  });

  it("fixa o limite de linhas e o código de erro", () => {
    expect(REPORT_EXPORT_MAX_ROWS).toBe(10_000);
    expect(REPORT_EXPORT_TOO_LARGE_CODE).toBe("REPORT_EXPORT_TOO_LARGE");
  });
});

describe("resolveReportPeriod", () => {
  const today = "2026-12-22";

  it("sem from/to cobre desde 2015-01-01 até hoje", () => {
    expect(resolveReportPeriod({}, today)).toEqual({
      from: "2015-01-01",
      to: today,
    });
  });

  it("só from vai até hoje", () => {
    expect(resolveReportPeriod({ from: "2026-01-10" }, today)).toEqual({
      from: "2026-01-10",
      to: today,
    });
  });

  it("from futuro sem to vira o período de um dia, nunca invertido", () => {
    expect(resolveReportPeriod({ from: "2027-03-01" }, today)).toEqual({
      from: "2027-03-01",
      to: "2027-03-01",
    });
  });

  it("só to começa em 2015-01-01", () => {
    expect(resolveReportPeriod({ to: "2020-05-31" }, today)).toEqual({
      from: "2015-01-01",
      to: "2020-05-31",
    });
  });

  it("mantém from/to informados", () => {
    const period = { from: "2026-11-01", to: "2026-11-30" };
    expect(resolveReportPeriod(period, today)).toEqual(period);
  });
});

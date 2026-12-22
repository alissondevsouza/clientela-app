import { z } from "zod";
import { paginated, paginationQuerySchema } from "./pagination";
import { DATE_FILTER_MAX_DATE, SOLD_ON_MIN_DATE } from "./sales";

export const reportOrderValues = ["asc", "desc"] as const;

export type ReportOrder = (typeof reportOrderValues)[number];

export const productsReportSortValues = [
  "qty",
  "soldCents",
  "profitCents",
  "marginBps",
  "name",
] as const;

export type ProductsReportSort = (typeof productsReportSortValues)[number];

export const clientsReportSortValues = [
  "soldCents",
  "salesCount",
  "avgTicketCents",
  "lastSoldAt",
  "name",
] as const;

export type ClientsReportSort = (typeof clientsReportSortValues)[number];

export const salesReportSortValues = [
  "soldAt",
  "totalCents",
  "profitCents",
  "clientName",
] as const;

export type SalesReportSort = (typeof salesReportSortValues)[number];

// O escopo Vendido (ADR-0026) exclui as canceladas, então a linha do relatório
// nunca carrega esse status.
export const salesReportStatusValues = ["open", "completed"] as const;

export type SalesReportStatus = (typeof salesReportStatusValues)[number];

// ---------------------------------------------------------------------------
// Query
// ---------------------------------------------------------------------------

const SEARCH_MAX_LENGTH = 100;

const FROM_INVALID_MESSAGE = "Informe a data inicial (data válida)";
const TO_INVALID_MESSAGE = "Informe a data final (data válida)";
const DATE_RANGE_MESSAGE = "deve estar entre 01/01/2015 e 31/12/2099";
const FROM_OUT_OF_RANGE_MESSAGE = `A data inicial ${DATE_RANGE_MESSAGE}`;
const TO_OUT_OF_RANGE_MESSAGE = `A data final ${DATE_RANGE_MESSAGE}`;
const FROM_AFTER_TO_MESSAGE =
  "A data inicial não pode ser depois da data final";
const SEARCH_INVALID_MESSAGE = "Informe um único texto de busca";
const SEARCH_MAX_MESSAGE = "A busca deve ter no máximo 100 caracteres";
const SEARCH_CONTROL_MESSAGE = "A busca contém caracteres inválidos";
const SORT_INVALID_MESSAGE = "Ordenação inválida";
const ORDER_INVALID_MESSAGE = "Direção de ordenação inválida";

// O Postgres recusa o byte nulo em `text`; os demais controles não têm uso numa
// busca por nome.
export const hasNoControlCharacters = (value: string): boolean =>
  !/\p{Cc}/u.test(value);

const isOutOfReportRange = (date: string): boolean =>
  date < SOLD_ON_MIN_DATE || date > DATE_FILTER_MAX_DATE;

// Filtros comuns ao relatório e à exportação: um só construtor garante as mesmas
// regras, defaults e mensagens nos dois.
// `error` no nível do tipo: parâmetro repetido na URL chega como lista e, sem
// ele, o Zod responderia em inglês (lesson Zod v4).
const buildReportFilterShape = <
  const SortValues extends readonly [string, ...string[]],
>(
  sortValues: SortValues,
  defaultSort: SortValues[number],
) => ({
  // `abort`: data mal formada não pode seguir para a checagem de faixa e
  // render uma segunda mensagem, enganosa.
  from: z.iso.date({ error: FROM_INVALID_MESSAGE, abort: true }).optional(),
  to: z.iso.date({ error: TO_INVALID_MESSAGE, abort: true }).optional(),
  search: z
    .string({ error: SEARCH_INVALID_MESSAGE })
    .trim()
    .max(SEARCH_MAX_LENGTH, SEARCH_MAX_MESSAGE)
    .refine(hasNoControlCharacters, SEARCH_CONTROL_MESSAGE)
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  sort: z
    .enum(sortValues, { error: SORT_INVALID_MESSAGE })
    .prefault(defaultSort),
  order: z
    .enum(reportOrderValues, { error: ORDER_INVALID_MESSAGE })
    .default("desc"),
});

const refineReportPeriod = (
  value: { from?: string | undefined; to?: string | undefined },
  ctx: z.RefinementCtx,
): void => {
  if (value.from !== undefined && isOutOfReportRange(value.from)) {
    ctx.addIssue({
      code: "custom",
      path: ["from"],
      message: FROM_OUT_OF_RANGE_MESSAGE,
    });
  }
  if (value.to !== undefined && isOutOfReportRange(value.to)) {
    ctx.addIssue({
      code: "custom",
      path: ["to"],
      message: TO_OUT_OF_RANGE_MESSAGE,
    });
  }
  if (
    value.from !== undefined &&
    value.to !== undefined &&
    value.from > value.to
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["to"],
      message: FROM_AFTER_TO_MESSAGE,
    });
  }
};

const buildReportQuerySchema = <
  const SortValues extends readonly [string, ...string[]],
>(
  sortValues: SortValues,
  defaultSort: SortValues[number],
) =>
  paginationQuerySchema
    .extend(buildReportFilterShape(sortValues, defaultSort))
    .superRefine(refineReportPeriod);

// Sem paginação: `page`/`perPage` enviados são descartados pelo `z.object`.
const buildReportExportQuerySchema = <
  const SortValues extends readonly [string, ...string[]],
>(
  sortValues: SortValues,
  defaultSort: SortValues[number],
) =>
  z
    .object(buildReportFilterShape(sortValues, defaultSort))
    .superRefine(refineReportPeriod);

export const productsReportQuerySchema = buildReportQuerySchema(
  productsReportSortValues,
  "qty",
);

export type ProductsReportQueryInput = z.input<
  typeof productsReportQuerySchema
>;
export type ProductsReportQuery = z.output<typeof productsReportQuerySchema>;

export const productsReportExportQuerySchema = buildReportExportQuerySchema(
  productsReportSortValues,
  "qty",
);

export type ProductsReportExportQueryInput = z.input<
  typeof productsReportExportQuerySchema
>;
export type ProductsReportExportQuery = z.output<
  typeof productsReportExportQuerySchema
>;

export const clientsReportQuerySchema = buildReportQuerySchema(
  clientsReportSortValues,
  "soldCents",
);

export type ClientsReportQueryInput = z.input<typeof clientsReportQuerySchema>;
export type ClientsReportQuery = z.output<typeof clientsReportQuerySchema>;

export const clientsReportExportQuerySchema = buildReportExportQuerySchema(
  clientsReportSortValues,
  "soldCents",
);

export type ClientsReportExportQueryInput = z.input<
  typeof clientsReportExportQuerySchema
>;
export type ClientsReportExportQuery = z.output<
  typeof clientsReportExportQuerySchema
>;

export const salesReportQuerySchema = buildReportQuerySchema(
  salesReportSortValues,
  "soldAt",
);

export type SalesReportQueryInput = z.input<typeof salesReportQuerySchema>;
export type SalesReportQuery = z.output<typeof salesReportQuerySchema>;

export const salesReportExportQuerySchema = buildReportExportQuerySchema(
  salesReportSortValues,
  "soldAt",
);

export type SalesReportExportQueryInput = z.input<
  typeof salesReportExportQuerySchema
>;
export type SalesReportExportQuery = z.output<
  typeof salesReportExportQuerySchema
>;

// ---------------------------------------------------------------------------
// Período
// ---------------------------------------------------------------------------

export const reportPeriodSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
});

export type ReportPeriod = z.infer<typeof reportPeriodSchema>;

/**
 * Aplica os defaults do período (RF-04) sobre uma query já validada. `to`
 * ausente nunca fica antes de `from`: um `from` futuro vira o período de um dia
 * `from..from`, nunca um período invertido.
 */
export function resolveReportPeriod(
  query: { from?: string | undefined; to?: string | undefined },
  todayIso: string,
): ReportPeriod {
  const from = query.from ?? SOLD_ON_MIN_DATE;
  const to = query.to ?? (todayIso > from ? todayIso : from);
  return { from, to };
}

// ---------------------------------------------------------------------------
// Exportação
// ---------------------------------------------------------------------------

export const reportKindValues = ["products", "clients", "sales"] as const;

export type ReportKind = (typeof reportKindValues)[number];

export const REPORT_EXPORT_MAX_ROWS = 10_000;

export const REPORT_EXPORT_TOO_LARGE_CODE = "REPORT_EXPORT_TOO_LARGE";

const REPORT_EXPORT_FILENAME_SLUGS = {
  products: "produtos",
  clients: "clientes",
  sales: "vendas",
} as const satisfies Record<ReportKind, string>;

export const REPORT_EXPORT_FILENAME_PATTERN =
  /^relatorio-(?:produtos|clientes|vendas)_\d{4}-\d{2}-\d{2}_a_\d{4}-\d{2}-\d{2}\.xlsx$/;

// Recebe o período resolvido, nunca a busca: o nome não carrega dado pessoal.
export function reportExportFilename(
  kind: ReportKind,
  period: ReportPeriod,
): string {
  return `relatorio-${REPORT_EXPORT_FILENAME_SLUGS[kind]}_${period.from}_a_${period.to}.xlsx`;
}

export const isReportExportFilename = (filename: string): boolean =>
  REPORT_EXPORT_FILENAME_PATTERN.test(filename);

// ---------------------------------------------------------------------------
// Respostas
// ---------------------------------------------------------------------------

const countSchema = z.number().int().min(0);
const soldCentsSchema = z.number().int().min(0);
// Lucro e margem podem ser negativos (venda abaixo do custo).
const profitCentsSchema = z.number().int();
const marginBpsSchema = z.number().int().nullable();
const avgTicketCentsSchema = z.number().int().min(0);

export const productsReportRowSchema = z.object({
  productId: z.uuid().nullable(),
  name: z.string(),
  qty: countSchema,
  soldCents: soldCentsSchema,
  profitCents: profitCentsSchema,
  marginBps: marginBpsSchema,
});

export type ProductsReportRow = z.infer<typeof productsReportRowSchema>;

export const productsReportSummarySchema = z.object({
  productsCount: countSchema,
  qty: countSchema,
  soldCents: soldCentsSchema,
  profitCents: profitCentsSchema,
  marginBps: marginBpsSchema,
});

export type ProductsReportSummary = z.infer<typeof productsReportSummarySchema>;

export const productsReportSchema = paginated(productsReportRowSchema).extend({
  period: reportPeriodSchema,
  summary: productsReportSummarySchema,
});

export type ProductsReport = z.infer<typeof productsReportSchema>;

export const clientsReportRowSchema = z.object({
  clientId: z.uuid(),
  name: z.string(),
  salesCount: countSchema,
  soldCents: soldCentsSchema,
  avgTicketCents: avgTicketCentsSchema,
  lastSoldAt: z.iso.datetime(),
});

export type ClientsReportRow = z.infer<typeof clientsReportRowSchema>;

export const clientsReportUnlinkedSchema = z.object({
  salesCount: countSchema,
  soldCents: soldCentsSchema,
});

export type ClientsReportUnlinked = z.infer<typeof clientsReportUnlinkedSchema>;

export const clientsReportSummarySchema = z.object({
  clientsCount: countSchema,
  salesCount: countSchema,
  soldCents: soldCentsSchema,
  avgTicketCents: avgTicketCentsSchema.nullable(),
  unlinked: clientsReportUnlinkedSchema,
});

export type ClientsReportSummary = z.infer<typeof clientsReportSummarySchema>;

export const clientsReportSchema = paginated(clientsReportRowSchema).extend({
  period: reportPeriodSchema,
  summary: clientsReportSummarySchema,
});

export type ClientsReport = z.infer<typeof clientsReportSchema>;

export const salesReportRowSchema = z.object({
  saleId: z.uuid(),
  soldAt: z.iso.datetime(),
  clientId: z.uuid().nullable(),
  clientName: z.string(),
  itemsQty: countSchema,
  totalCents: soldCentsSchema,
  profitCents: profitCentsSchema,
  status: z.enum(salesReportStatusValues),
});

export type SalesReportRow = z.infer<typeof salesReportRowSchema>;

export const salesReportSummarySchema = z.object({
  salesCount: countSchema,
  soldCents: soldCentsSchema,
  profitCents: profitCentsSchema,
  avgTicketCents: avgTicketCentsSchema.nullable(),
  marginBps: marginBpsSchema,
});

export type SalesReportSummary = z.infer<typeof salesReportSummarySchema>;

export const salesReportSchema = paginated(salesReportRowSchema).extend({
  period: reportPeriodSchema,
  summary: salesReportSummarySchema,
});

export type SalesReport = z.infer<typeof salesReportSchema>;

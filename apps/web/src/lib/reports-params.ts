// Estado das telas de relatório derivado da URL (RF-30..RF-32, RF-37). Módulo
// puro: "hoje" é sempre injetado e nada aqui lê o relógio real.

import {
  addMonthsClamped,
  addMonthsToYearMonth,
  type ClientsReportSort,
  clientsReportSortValues,
  DATE_FILTER_MAX_DATE,
  hasNoControlCharacters,
  lastDayOfYearMonth,
  nextDayIso,
  type ProductsReportSort,
  productsReportSortValues,
  type ReportOrder,
  type ReportPeriod,
  reportOrderValues,
  type SalesReportSort,
  SOLD_ON_MIN_DATE,
  salesReportSortValues,
  yearMonthOfDate,
} from "@clientela/shared";
import { z } from "zod";
import {
  CLIENTS_REPORT_PATH,
  PRODUCTS_REPORT_PATH,
  SALES_REPORT_PATH,
} from "./reports-links";

const PAGE_DEFAULT = 1;
const ORDER_DEFAULT: ReportOrder = "desc";
const SEARCH_MAX_LENGTH = 100;
const MONTHS_PER_YEAR = 12;

export const REGISTER_SALE_LABEL = "Registrar venda";
export const REGISTER_SALE_HREF = "/crm/sales/new";
export const CLEAR_SEARCH_LABEL = "Limpar busca";

export type ReportConfig<Sort extends string> = {
  path: string;
  sortValues: readonly Sort[];
  defaultSort: Sort;
  emptyPeriodText: string;
  countNoun: { singular: string; plural: string };
};

export const PRODUCTS_REPORT_CONFIG: ReportConfig<ProductsReportSort> = {
  path: PRODUCTS_REPORT_PATH,
  sortValues: productsReportSortValues,
  defaultSort: "qty",
  emptyPeriodText: "Nenhum produto vendido neste período",
  countNoun: { singular: "produto", plural: "produtos" },
};

export const CLIENTS_REPORT_CONFIG: ReportConfig<ClientsReportSort> = {
  path: CLIENTS_REPORT_PATH,
  sortValues: clientsReportSortValues,
  defaultSort: "soldCents",
  emptyPeriodText: "Nenhuma cliente com compra neste período",
  countNoun: { singular: "cliente", plural: "clientes" },
};

export const SALES_REPORT_CONFIG: ReportConfig<SalesReportSort> = {
  path: SALES_REPORT_PATH,
  sortValues: salesReportSortValues,
  defaultSort: "soldAt",
  emptyPeriodText: "Nenhuma venda neste período",
  countNoun: { singular: "venda", plural: "vendas" },
};

export type ReportSearchParams = Record<string, string | string[] | undefined>;

export type ReportParams<Sort extends string> = {
  from: string;
  to: string;
  search: string | undefined;
  sort: Sort;
  order: ReportOrder;
  page: number;
};

// ---------------------------------------------------------------------------
// Parser (RF-30): nunca lança — valor inválido (inclusive parâmetro repetido,
// que chega como array) é tratado como ausente.
// ---------------------------------------------------------------------------

const dateSchema = z.iso
  .date()
  .refine((value) => value >= SOLD_ON_MIN_DATE && value <= DATE_FILTER_MAX_DATE)
  .optional()
  .catch(undefined);

const searchSchema = z
  .string()
  .trim()
  .min(1)
  .max(SEARCH_MAX_LENGTH)
  .refine(hasNoControlCharacters)
  .optional()
  .catch(undefined);

const orderSchema = z.enum(reportOrderValues).catch(ORDER_DEFAULT);

const pageSchema = z.coerce.number().int().min(1).catch(PAGE_DEFAULT);

const singleParam = (
  value: string | string[] | undefined,
): string | undefined => (typeof value === "string" ? value : undefined);

const resolvePeriod = (
  from: string | undefined,
  to: string | undefined,
  todayIso: string,
): ReportPeriod => {
  if (from === undefined && to === undefined) {
    return { from: `${yearMonthOfDate(todayIso)}-01`, to: todayIso };
  }
  const start = from ?? SOLD_ON_MIN_DATE;
  const end = to ?? todayIso;
  return start > end ? { from: end, to: start } : { from: start, to: end };
};

export function parseReportSearchParams<Sort extends string>(
  config: ReportConfig<Sort>,
  searchParams: ReportSearchParams,
  todayIso: string,
): ReportParams<Sort> {
  const rawSort = singleParam(searchParams.sort);
  const period = resolvePeriod(
    dateSchema.parse(singleParam(searchParams.from)),
    dateSchema.parse(singleParam(searchParams.to)),
    todayIso,
  );

  return {
    ...period,
    search: searchSchema.parse(singleParam(searchParams.search)),
    sort:
      config.sortValues.find((value) => value === rawSort) ??
      config.defaultSort,
    order: orderSchema.parse(singleParam(searchParams.order)),
    page: pageSchema.parse(singleParam(searchParams.page)),
  };
}

// ---------------------------------------------------------------------------
// Hrefs
// ---------------------------------------------------------------------------

/**
 * Href do relatório com o estado completo de `base` mais `overrides`. Qualquer
 * troca volta para a página 1; só `overrides.page` preserva a paginação. Uma
 * chave presente com `undefined` remove o filtro (ex.: `search`).
 */
export function buildReportHref<Sort extends string>(
  config: ReportConfig<Sort>,
  base: ReportParams<Sort>,
  overrides: Partial<ReportParams<Sort>> = {},
): string {
  const merged = { ...base, ...overrides };
  const page = overrides.page ?? PAGE_DEFAULT;

  const query = new URLSearchParams({ from: merged.from, to: merged.to });
  if (merged.search !== undefined) {
    query.set("search", merged.search);
  }
  query.set("sort", merged.sort);
  query.set("order", merged.order);
  if (page > PAGE_DEFAULT) {
    query.set("page", String(page));
  }
  return `${config.path}?${query.toString()}`;
}

// ---------------------------------------------------------------------------
// Atalhos de período (RF-31)
// ---------------------------------------------------------------------------

export type PeriodShortcutKey =
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "last12Months"
  | "all";

export type PeriodShortcut = ReportPeriod & {
  key: PeriodShortcutKey;
  label: string;
  href: string;
  active: boolean;
};

// A ordem é contrato: define a precedência da marcação quando dois atalhos
// coincidem (em janeiro, "Este mês" vence "Este ano").
const shortcutPeriods = (
  todayIso: string,
): ReadonlyArray<ReportPeriod & { key: PeriodShortcutKey; label: string }> => {
  const currentMonth = yearMonthOfDate(todayIso);
  const previousMonth = addMonthsToYearMonth(currentMonth, -1);

  return [
    {
      key: "thisMonth",
      label: "Este mês",
      from: `${currentMonth}-01`,
      to: todayIso,
    },
    {
      key: "lastMonth",
      label: "Mês passado",
      from: `${previousMonth}-01`,
      to: lastDayOfYearMonth(previousMonth),
    },
    {
      key: "thisYear",
      label: "Este ano",
      from: `${currentMonth.slice(0, 4)}-01-01`,
      to: todayIso,
    },
    {
      key: "last12Months",
      label: "Últimos 12 meses",
      from: nextDayIso(addMonthsClamped(todayIso, -MONTHS_PER_YEAR)),
      to: todayIso,
    },
    { key: "all", label: "Tudo", from: SOLD_ON_MIN_DATE, to: todayIso },
  ];
};

export function reportPeriodShortcuts<Sort extends string>(
  config: ReportConfig<Sort>,
  params: ReportParams<Sort>,
  todayIso: string,
): PeriodShortcut[] {
  const periods = shortcutPeriods(todayIso);
  const activeKey = periods.find(
    ({ from, to }) => from === params.from && to === params.to,
  )?.key;

  return periods.map((period) => ({
    ...period,
    href: buildReportHref(config, params, {
      from: period.from,
      to: period.to,
    }),
    active: period.key === activeKey,
  }));
}

// ---------------------------------------------------------------------------
// Cabeçalho ordenável (RF-32)
// ---------------------------------------------------------------------------

export type ReportColumnKind = "text" | "number" | "date";

export type SortHeaderLink = {
  href: string;
  active: boolean;
  ariaSort: "ascending" | "descending" | undefined;
};

const invertOrder = (order: ReportOrder): ReportOrder =>
  order === "asc" ? "desc" : "asc";

const initialOrder = (kind: ReportColumnKind): ReportOrder =>
  kind === "text" ? "asc" : "desc";

export function reportSortHeaderLink<Sort extends string>(
  config: ReportConfig<Sort>,
  params: ReportParams<Sort>,
  column: { sort: Sort; kind: ReportColumnKind },
): SortHeaderLink {
  const active = params.sort === column.sort;
  const href = buildReportHref(config, params, {
    sort: column.sort,
    order: active ? invertOrder(params.order) : initialOrder(column.kind),
  });
  if (!active) {
    return { href, active, ariaSort: undefined };
  }
  return {
    href,
    active,
    ariaSort: params.order === "asc" ? "ascending" : "descending",
  };
}

// ---------------------------------------------------------------------------
// Estado da tela, contagem e paginação (RF-33, RF-37)
// ---------------------------------------------------------------------------

export type ReportViewState =
  | { kind: "empty-period" }
  | { kind: "empty-search"; search: string }
  | { kind: "redirect"; lastPage: number }
  | { kind: "content" };

export function reportTotalPages(total: number, perPage: number): number {
  return Math.max(PAGE_DEFAULT, Math.ceil(total / perPage));
}

/** Vazio é decidido por `total`, nunca por `data` vazia (RF-37). */
export function reportViewState(input: {
  total: number;
  page: number;
  perPage: number;
  search: string | undefined;
}): ReportViewState {
  const { total, page, perPage, search } = input;
  if (total === 0) {
    return search === undefined
      ? { kind: "empty-period" }
      : { kind: "empty-search", search };
  }
  const lastPage = reportTotalPages(total, perPage);
  return page > lastPage ? { kind: "redirect", lastPage } : { kind: "content" };
}

export function reportEmptySearchText(search: string): string {
  return `Nenhum resultado para “${search}”`;
}

export function reportResultCountText<Sort extends string>(
  config: ReportConfig<Sort>,
  total: number,
): string {
  const { singular, plural } = config.countNoun;
  return `${total} ${total === 1 ? singular : plural}`;
}

export type ReportPagination = {
  pageText: string;
  previousHref: string | null;
  nextHref: string | null;
};

export function reportPagination<Sort extends string>(
  config: ReportConfig<Sort>,
  params: ReportParams<Sort>,
  { total, perPage }: { total: number; perPage: number },
): ReportPagination {
  const totalPages = reportTotalPages(total, perPage);
  const { page } = params;

  return {
    pageText: `Página ${page} de ${totalPages}`,
    previousHref:
      page > PAGE_DEFAULT
        ? buildReportHref(config, params, { page: page - 1 })
        : null,
    nextHref:
      page < totalPages
        ? buildReportHref(config, params, { page: page + 1 })
        : null,
  };
}

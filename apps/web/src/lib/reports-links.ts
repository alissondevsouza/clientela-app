// Rotas da área de Relatórios e links da home para ela (RF-28/RF-36) e das
// linhas dos relatórios (RF-35). Só IDs e datas na querystring — NUNCA nome ou
// telefone (security.md).

import type { ResolvedDashboardPeriod } from "@clientela/shared";
import { productHref } from "./dashboard-links";

export const REPORTS_PATH = "/crm/reports";
export const PRODUCTS_REPORT_PATH = "/crm/reports/products";
export const CLIENTS_REPORT_PATH = "/crm/reports/clients";
export const SALES_REPORT_PATH = "/crm/reports/sales";

const DELETED_PRODUCT_LABEL = "excluído";

type PeriodBounds = Pick<ResolvedDashboardPeriod, "startDate" | "endDate">;

const withPeriod = (path: string, period: PeriodBounds | undefined): string => {
  if (period === undefined) {
    return path;
  }
  const params = new URLSearchParams({
    from: period.startDate,
    to: period.endDate,
  });
  return `${path}?${params.toString()}`;
};

export function reportsHref(): string {
  return REPORTS_PATH;
}

export function productsReportHref(period?: PeriodBounds): string {
  return withPeriod(PRODUCTS_REPORT_PATH, period);
}

export function clientsReportHref(period?: PeriodBounds): string {
  return withPeriod(CLIENTS_REPORT_PATH, period);
}

export function salesReportHref(period?: PeriodBounds): string {
  return withPeriod(SALES_REPORT_PATH, period);
}

export type ProductRowTarget =
  | { href: string; note: null }
  | { href: null; note: string };

/** Produto excluído (`productId` nulo) não tem tela: texto com indicação (RF-35). */
export function productRowTarget(productId: string | null): ProductRowTarget {
  return productId === null
    ? { href: null, note: DELETED_PRODUCT_LABEL }
    : { href: productHref(productId), note: null };
}

// Formatação específica dos relatórios (RF-34, RF-35). Moeda e datas vêm de
// `format.ts` (`formatBRL` já leva o sinal do valor negativo;
// `formatLocalDateBr` usa o fuso da aplicação).

import type { ClientsReportUnlinked } from "@clientela/shared";
import { formatBRL } from "./format";

const BPS_PER_UNIT = 10_000;
const EMPTY_VALUE_TEXT = "—";

const marginFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  // O que arredonda para zero sai sem sinal ("0,0%", nunca "-0,0%").
  signDisplay: "negative",
});

/** Margem em pontos-base → percentual com uma casa (`3250` → "32,5%"). */
export function formatMarginBps(marginBps: number | null): string {
  return marginBps === null
    ? EMPTY_VALUE_TEXT
    : marginFormatter.format(marginBps / BPS_PER_UNIT);
}

/** Destaque de prejuízo segue o valor exibido, não os pontos-base crus. */
export function isNegativeMargin(marginBps: number | null): boolean {
  return formatMarginBps(marginBps).startsWith("-");
}

/** Ticket médio do `summary`: `—` quando não há venda. */
export function formatOptionalBRL(cents: number | null): string {
  return cents === null ? EMPTY_VALUE_TEXT : formatBRL(cents);
}

/** Critério do destaque visual de lucro negativo (o sinal vai no texto). */
export function isNegativeAmount(value: number | null): boolean {
  return value !== null && value < 0;
}

/** Nota de reconciliação do relatório de Clientes; `null` quando não se aplica. */
export function unlinkedSalesNote(
  unlinked: ClientsReportUnlinked,
): string | null {
  const { salesCount, soldCents } = unlinked;
  if (salesCount === 0) {
    return null;
  }
  const amount = formatBRL(soldCents);
  return salesCount === 1
    ? `1 venda sem cliente vinculada (${amount}) não aparece nesta lista`
    : `${salesCount} vendas sem cliente vinculada (${amount}) não aparecem nesta lista`;
}

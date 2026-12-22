import {
  appLocalDateIso,
  type SalesReportRow,
  type SalesReportSort,
} from "@clientela/shared";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ReportScreen } from "@/components/reports/report-screen";
import type { ReportColumn } from "@/components/reports/report-table";
import { SaleStatusBadge } from "@/components/sales/sale-status-badge";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { saleHref } from "@/lib/dashboard-links";
import { loadWebEnv } from "@/lib/env";
import { formatBRL, formatLocalDateBr } from "@/lib/format";
import { getSalesReport } from "@/lib/reports-api";
import { reportExportNotice } from "@/lib/reports-export";
import {
  formatMarginBps,
  formatOptionalBRL,
  isNegativeAmount,
  isNegativeMargin,
} from "@/lib/reports-format";
import {
  parseReportSearchParams,
  type ReportSearchParams,
  SALES_REPORT_CONFIG,
} from "@/lib/reports-params";

const PAGE_TITLE = "Relatório de vendas";
const SEARCH_LABEL = "Buscar cliente";
const LOGIN_PATH = "/login";
const NO_CLIENT_TEXT = "—";

export const metadata: Metadata = {
  title: PAGE_TITLE,
};

const COLUMNS: ReadonlyArray<ReportColumn<SalesReportRow, SalesReportSort>> = [
  {
    header: "Data",
    kind: "date",
    sort: "soldAt",
    value: (row) => ({ content: formatLocalDateBr(row.soldAt) }),
  },
  {
    header: "Cliente",
    kind: "text",
    sort: "clientName",
    name: (row) => ({
      text: row.clientName || NO_CLIENT_TEXT,
      href: saleHref(row.saleId),
      note: null,
    }),
  },
  {
    header: "Itens",
    kind: "number",
    value: (row) => ({ content: row.itemsQty }),
  },
  {
    header: "Total",
    kind: "number",
    sort: "totalCents",
    value: (row) => ({ content: formatBRL(row.totalCents) }),
  },
  {
    header: "Lucro",
    kind: "number",
    sort: "profitCents",
    value: (row) => ({
      content: formatBRL(row.profitCents),
      negative: isNegativeAmount(row.profitCents),
    }),
  },
  {
    header: "Situação",
    kind: "text",
    value: (row) => ({ content: <SaleStatusBadge status={row.status} /> }),
  },
];

type CrmSalesReportPageProps = {
  searchParams: Promise<ReportSearchParams>;
};

export default async function CrmSalesReportPage({
  searchParams,
}: CrmSalesReportPageProps) {
  const todayIso = appLocalDateIso(new Date().toISOString());
  const rawSearchParams = await searchParams;
  const params = parseReportSearchParams(
    SALES_REPORT_CONFIG,
    rawSearchParams,
    todayIso,
  );

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    redirect(LOGIN_PATH);
  }

  const result = await getSalesReport(params, {
    fetchImpl: fetch,
    apiUrl: loadWebEnv().API_URL,
    token,
  });
  if (!result.ok) {
    throw new Error(result.message);
  }
  const { summary, data, total, perPage } = result.report;

  return (
    <ReportScreen
      title={PAGE_TITLE}
      searchLabel={SEARCH_LABEL}
      config={SALES_REPORT_CONFIG}
      params={params}
      todayIso={todayIso}
      columns={COLUMNS}
      rows={data}
      rowKey={(row) => row.saleId}
      total={total}
      perPage={perPage}
      exportNotice={reportExportNotice(rawSearchParams)}
      summary={[
        { label: "Vendas", value: String(summary.salesCount) },
        { label: "Vendido", value: formatBRL(summary.soldCents) },
        {
          label: "Lucro estimado",
          value: formatBRL(summary.profitCents),
          negative: isNegativeAmount(summary.profitCents),
        },
        {
          label: "Ticket médio",
          value: formatOptionalBRL(summary.avgTicketCents),
        },
        {
          label: "Margem",
          value: formatMarginBps(summary.marginBps),
          negative: isNegativeMargin(summary.marginBps),
        },
      ]}
    />
  );
}

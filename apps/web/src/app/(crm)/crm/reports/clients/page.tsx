import {
  appLocalDateIso,
  type ClientsReportRow,
  type ClientsReportSort,
} from "@clientela/shared";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ReportScreen } from "@/components/reports/report-screen";
import type { ReportColumn } from "@/components/reports/report-table";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { clientHref } from "@/lib/dashboard-links";
import { loadWebEnv } from "@/lib/env";
import { formatBRL, formatLocalDateBr } from "@/lib/format";
import { getClientsReport } from "@/lib/reports-api";
import { reportExportNotice } from "@/lib/reports-export";
import { formatOptionalBRL, unlinkedSalesNote } from "@/lib/reports-format";
import {
  CLIENTS_REPORT_CONFIG,
  parseReportSearchParams,
  type ReportSearchParams,
} from "@/lib/reports-params";

const PAGE_TITLE = "Relatório de clientes";
const SEARCH_LABEL = "Buscar cliente";
const LOGIN_PATH = "/login";

export const metadata: Metadata = {
  title: PAGE_TITLE,
};

const COLUMNS: ReadonlyArray<
  ReportColumn<ClientsReportRow, ClientsReportSort>
> = [
  {
    header: "Cliente",
    kind: "text",
    sort: "name",
    name: (row) => ({
      text: row.name,
      href: clientHref(row.clientId),
      note: null,
    }),
  },
  {
    header: "Compras",
    kind: "number",
    sort: "salesCount",
    value: (row) => ({ content: row.salesCount }),
  },
  {
    header: "Total",
    kind: "number",
    sort: "soldCents",
    value: (row) => ({ content: formatBRL(row.soldCents) }),
  },
  {
    header: "Ticket médio",
    kind: "number",
    sort: "avgTicketCents",
    value: (row) => ({ content: formatBRL(row.avgTicketCents) }),
  },
  {
    header: "Última compra",
    kind: "date",
    sort: "lastSoldAt",
    value: (row) => ({ content: formatLocalDateBr(row.lastSoldAt) }),
  },
];

type CrmClientsReportPageProps = {
  searchParams: Promise<ReportSearchParams>;
};

export default async function CrmClientsReportPage({
  searchParams,
}: CrmClientsReportPageProps) {
  const todayIso = appLocalDateIso(new Date().toISOString());
  const rawSearchParams = await searchParams;
  const params = parseReportSearchParams(
    CLIENTS_REPORT_CONFIG,
    rawSearchParams,
    todayIso,
  );

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    redirect(LOGIN_PATH);
  }

  const result = await getClientsReport(params, {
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
      config={CLIENTS_REPORT_CONFIG}
      params={params}
      todayIso={todayIso}
      columns={COLUMNS}
      rows={data}
      rowKey={(row) => row.clientId}
      total={total}
      perPage={perPage}
      exportNotice={reportExportNotice(rawSearchParams)}
      note={unlinkedSalesNote(summary.unlinked)}
      summary={[
        { label: "Clientes", value: String(summary.clientsCount) },
        { label: "Compras", value: String(summary.salesCount) },
        { label: "Total", value: formatBRL(summary.soldCents) },
        {
          label: "Ticket médio",
          value: formatOptionalBRL(summary.avgTicketCents),
        },
      ]}
    />
  );
}

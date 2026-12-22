import {
  appLocalDateIso,
  type ProductsReportRow,
  type ProductsReportSort,
} from "@clientela/shared";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ReportScreen } from "@/components/reports/report-screen";
import type { ReportColumn } from "@/components/reports/report-table";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { loadWebEnv } from "@/lib/env";
import { formatBRL } from "@/lib/format";
import { getProductsReport } from "@/lib/reports-api";
import { reportExportNotice } from "@/lib/reports-export";
import {
  formatMarginBps,
  isNegativeAmount,
  isNegativeMargin,
} from "@/lib/reports-format";
import { productRowTarget } from "@/lib/reports-links";
import {
  PRODUCTS_REPORT_CONFIG,
  parseReportSearchParams,
  type ReportSearchParams,
} from "@/lib/reports-params";

const PAGE_TITLE = "Relatório de produtos";
const SEARCH_LABEL = "Buscar produto";
const LOGIN_PATH = "/login";

export const metadata: Metadata = {
  title: PAGE_TITLE,
};

const COLUMNS: ReadonlyArray<
  ReportColumn<ProductsReportRow, ProductsReportSort>
> = [
  {
    header: "Produto",
    kind: "text",
    sort: "name",
    name: (row) => ({ text: row.name, ...productRowTarget(row.productId) }),
  },
  {
    header: "Qtd.",
    sortLabel: "Quantidade",
    kind: "number",
    sort: "qty",
    value: (row) => ({ content: row.qty }),
  },
  {
    header: "Vendido",
    kind: "number",
    sort: "soldCents",
    value: (row) => ({ content: formatBRL(row.soldCents) }),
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
    header: "Margem",
    kind: "number",
    sort: "marginBps",
    value: (row) => ({
      content: formatMarginBps(row.marginBps),
      negative: isNegativeMargin(row.marginBps),
    }),
  },
];

type CrmProductsReportPageProps = {
  searchParams: Promise<ReportSearchParams>;
};

export default async function CrmProductsReportPage({
  searchParams,
}: CrmProductsReportPageProps) {
  const todayIso = appLocalDateIso(new Date().toISOString());
  const rawSearchParams = await searchParams;
  const params = parseReportSearchParams(
    PRODUCTS_REPORT_CONFIG,
    rawSearchParams,
    todayIso,
  );

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    redirect(LOGIN_PATH);
  }

  const result = await getProductsReport(params, {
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
      config={PRODUCTS_REPORT_CONFIG}
      params={params}
      todayIso={todayIso}
      columns={COLUMNS}
      rows={data}
      rowKey={(row) => row.productId ?? row.name}
      total={total}
      perPage={perPage}
      exportNotice={reportExportNotice(rawSearchParams)}
      summary={[
        { label: "Produtos", value: String(summary.productsCount) },
        { label: "Unidades", value: String(summary.qty) },
        { label: "Vendido", value: formatBRL(summary.soldCents) },
        {
          label: "Lucro estimado",
          value: formatBRL(summary.profitCents),
          negative: isNegativeAmount(summary.profitCents),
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

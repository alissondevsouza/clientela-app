// Estrutura comum das três telas de relatório: cada página busca os dados e
// declara só colunas, totais e textos. O estado (vazio, página além do fim ou
// conteúdo) é decidido por `reportViewState`, sempre pelo `total`.

import { Download } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ReportEmptyState } from "@/components/reports/report-empty-state";
import { ReportFilters } from "@/components/reports/report-filters";
import { ReportPagination } from "@/components/reports/report-pagination";
import {
  ReportSummary,
  type ReportSummaryItem,
} from "@/components/reports/report-summary";
import {
  type ReportColumn,
  ReportTable,
} from "@/components/reports/report-table";
import { buttonVariants } from "@/components/ui/button";
import { reportExportHref } from "@/lib/reports-export";
import { reportsHref } from "@/lib/reports-links";
import {
  buildReportHref,
  CLEAR_SEARCH_LABEL,
  REGISTER_SALE_HREF,
  REGISTER_SALE_LABEL,
  type ReportConfig,
  type ReportParams,
  reportEmptySearchText,
  reportPagination,
  reportResultCountText,
  reportViewState,
} from "@/lib/reports-params";
import { cn } from "@/lib/utils";

const BACK_LABEL = "Relatórios";
const EXPORT_LABEL = "Exportar planilha";

export type ReportScreenProps<Row, Sort extends string> = {
  title: string;
  searchLabel: string;
  config: ReportConfig<Sort>;
  params: ReportParams<Sort>;
  todayIso: string;
  columns: ReadonlyArray<ReportColumn<Row, Sort>>;
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  total: number;
  perPage: number;
  summary: readonly ReportSummaryItem[];
  // Aviso que vale no conteúdo E nos estados vazios.
  note?: string | null;
  // Falha da última exportação (RF-18); vale em qualquer estado.
  exportNotice?: string | null;
};

export function ReportScreen<Row, Sort extends string>({
  title,
  searchLabel,
  config,
  params,
  todayIso,
  columns,
  rows,
  rowKey,
  total,
  perPage,
  summary,
  note = null,
  exportNotice = null,
}: ReportScreenProps<Row, Sort>) {
  const state = reportViewState({
    total,
    page: params.page,
    perPage,
    search: params.search,
  });
  if (state.kind === "redirect") {
    redirect(buildReportHref(config, params, { page: state.lastPage }));
  }

  const noteBlock =
    note === null ? null : (
      <p className="rounded-xl bg-muted px-4 py-3 text-sm">{note}</p>
    );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link
          href={reportsHref()}
          className="inline-flex min-h-11 items-center self-start text-sm text-muted-foreground hover:underline focus-visible:underline md:min-h-0"
        >
          <span aria-hidden>←&nbsp;</span>
          {BACK_LABEL}
        </Link>
        <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      </header>

      {exportNotice === null ? null : (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
        >
          {exportNotice}
        </p>
      )}

      <ReportFilters
        config={config}
        params={params}
        todayIso={todayIso}
        searchLabel={searchLabel}
        columns={columns}
      />

      {state.kind === "content" ? (
        <>
          <ReportSummary items={summary} />
          {noteBlock}
          {/* <a> nativo sem `download`: o redirecionamento de erro precisa navegar. */}
          <a
            href={reportExportHref(config, params)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 md:h-8 md:self-end",
            )}
          >
            <Download aria-hidden />
            {EXPORT_LABEL}
          </a>
          <ReportTable
            caption={title}
            config={config}
            params={params}
            columns={columns}
            rows={rows}
            rowKey={rowKey}
          />
          <ReportPagination
            pagination={reportPagination(config, params, { total, perPage })}
            countText={reportResultCountText(config, total)}
          />
        </>
      ) : (
        <>
          {state.kind === "empty-search" ? (
            <ReportEmptyState
              text={reportEmptySearchText(state.search)}
              actionLabel={CLEAR_SEARCH_LABEL}
              actionHref={buildReportHref(config, params, {
                search: undefined,
              })}
            />
          ) : (
            <ReportEmptyState
              text={config.emptyPeriodText}
              actionLabel={REGISTER_SALE_LABEL}
              actionHref={REGISTER_SALE_HREF}
            />
          )}
          {noteBlock}
        </>
      )}
    </div>
  );
}

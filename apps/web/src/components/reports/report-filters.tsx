// Filtros dos relatórios (RF-31/RF-32): atalhos de período em links e um único
// formulário GET nativo — o estado resultante fica inteiro na URL.
//
// `<a>` e não `next/link` em toda navegação que só troca a querystring do mesmo
// relatório (atalhos, cabeçalhos, paginação, limpar busca): o roteador cliente do
// Next 16.2 descarta parte desses cliques em silêncio (URL e tela não mudam).

import type { ReportColumn } from "@/components/reports/report-table";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildReportHref,
  type ReportConfig,
  type ReportParams,
  reportPeriodShortcuts,
} from "@/lib/reports-params";
import { cn } from "@/lib/utils";

const SEARCH_MAX_LENGTH = 100;
const SHORTCUTS_LABEL = "Atalhos de período";
const FROM_LABEL = "De";
const TO_LABEL = "Até";
const SORT_LABEL = "Ordenar por";
const ORDER_LABEL = "Direção";
const DESC_LABEL = "Decrescente";
const ASC_LABEL = "Crescente";
const SUBMIT_LABEL = "Filtrar";

const FIELD_CLASS = "flex min-w-0 flex-col gap-1.5";
const SELECT_CLASS =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:h-8 md:text-sm";

export type ReportFiltersProps<Row, Sort extends string> = {
  config: ReportConfig<Sort>;
  params: ReportParams<Sort>;
  todayIso: string;
  searchLabel: string;
  columns: ReadonlyArray<ReportColumn<Row, Sort>>;
};

export function ReportFilters<Row, Sort extends string>({
  config,
  params,
  todayIso,
  searchLabel,
  columns,
}: ReportFiltersProps<Row, Sort>) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label={SHORTCUTS_LABEL} className="flex flex-wrap gap-2">
        {reportPeriodShortcuts(config, params, todayIso).map((shortcut) => (
          <a
            key={shortcut.key}
            href={shortcut.href}
            aria-current={shortcut.active ? "true" : undefined}
            className={cn(
              buttonVariants({
                variant: shortcut.active ? "default" : "outline",
                size: "sm",
              }),
              "h-11 md:h-8",
            )}
          >
            {shortcut.label}
          </a>
        ))}
      </nav>

      {/* `key`: os campos não são controlados; ao navegar por um link o
          formulário precisa ser remontado para refletir a nova URL. */}
      <form
        key={buildReportHref(config, params)}
        method="GET"
        action={config.path}
        className="grid grid-cols-2 gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
      >
        <div className={FIELD_CLASS}>
          <Label htmlFor="report-from">{FROM_LABEL}</Label>
          <Input
            id="report-from"
            name="from"
            type="date"
            defaultValue={params.from}
            className="h-11 md:h-8"
          />
        </div>
        <div className={FIELD_CLASS}>
          <Label htmlFor="report-to">{TO_LABEL}</Label>
          <Input
            id="report-to"
            name="to"
            type="date"
            defaultValue={params.to}
            className="h-11 md:h-8"
          />
        </div>
        <div className={cn(FIELD_CLASS, "col-span-2")}>
          <Label htmlFor="report-search">{searchLabel}</Label>
          <Input
            id="report-search"
            name="search"
            type="search"
            maxLength={SEARCH_MAX_LENGTH}
            defaultValue={params.search ?? ""}
            className="h-11 md:h-8"
          />
        </div>
        <div className={FIELD_CLASS}>
          <Label htmlFor="report-sort">{SORT_LABEL}</Label>
          <select
            id="report-sort"
            name="sort"
            defaultValue={params.sort}
            className={SELECT_CLASS}
          >
            {columns.map((column) =>
              column.sort === undefined ? null : (
                <option key={column.sort} value={column.sort}>
                  {column.sortLabel ?? column.header}
                </option>
              ),
            )}
          </select>
        </div>
        <div className={FIELD_CLASS}>
          <Label htmlFor="report-order">{ORDER_LABEL}</Label>
          <select
            id="report-order"
            name="order"
            defaultValue={params.order}
            className={SELECT_CLASS}
          >
            <option value="desc">{DESC_LABEL}</option>
            <option value="asc">{ASC_LABEL}</option>
          </select>
        </div>
        <Button
          type="submit"
          variant="outline"
          className="col-span-2 h-11 sm:justify-self-start md:h-8"
        >
          {SUBMIT_LABEL}
        </Button>
      </form>
    </div>
  );
}

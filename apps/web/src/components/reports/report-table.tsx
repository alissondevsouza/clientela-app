// Linhas de um relatório em duas apresentações geradas da MESMA definição de
// colunas (RF-33): cartões empilhados abaixo de `md`, tabela semântica em `md+`.
// Os cabeçalhos ordenáveis são links (RF-32) — sem JavaScript próprio.

import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  type ReportColumnKind,
  type ReportConfig,
  type ReportParams,
  reportSortHeaderLink,
} from "@/lib/reports-params";
import { cn } from "@/lib/utils";

export type ReportRowName = {
  text: string;
  href: string | null;
  note: string | null;
};

export type ReportCell = {
  content: ReactNode;
  negative?: boolean;
};

type ReportColumnBase<Sort extends string> = {
  header: string;
  kind: ReportColumnKind;
  sort?: Sort;
  // Rótulo no "Ordenar por" quando o cabeçalho da tabela é abreviado.
  sortLabel?: string;
};

/** A coluna com `name` é o destaque do cartão e a que carrega o link da linha. */
export type ReportColumn<Row, Sort extends string> = ReportColumnBase<Sort> &
  ({ name: (row: Row) => ReportRowName } | { value: (row: Row) => ReportCell });

const NEGATIVE_CLASS = "font-medium text-destructive";
const NOTE_CLASS = "shrink-0 text-xs font-normal text-muted-foreground";
const LINK_CLASS =
  "rounded-sm outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring";

const isNumeric = (kind: ReportColumnKind): boolean => kind === "number";

function RowName({
  name,
  linkClassName,
}: {
  name: ReportRowName;
  linkClassName?: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {name.href === null ? (
        <span className="truncate">{name.text}</span>
      ) : (
        <Link href={name.href} className={cn(LINK_CLASS, linkClassName)}>
          <span className="truncate">{name.text}</span>
        </Link>
      )}
      {name.note !== null ? (
        <span className={NOTE_CLASS}>({name.note})</span>
      ) : null}
    </span>
  );
}

export type ReportTableProps<Row, Sort extends string> = {
  caption: string;
  config: ReportConfig<Sort>;
  params: ReportParams<Sort>;
  columns: ReadonlyArray<ReportColumn<Row, Sort>>;
  rows: readonly Row[];
  rowKey: (row: Row) => string;
};

export function ReportTable<Row, Sort extends string>({
  caption,
  config,
  params,
  columns,
  rows,
  rowKey,
}: ReportTableProps<Row, Sort>) {
  return (
    <>
      <ul className="flex list-none flex-col gap-3 p-0 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)}>
            <Card size="sm">
              <CardContent className="flex flex-col gap-2">
                {columns.map((column) =>
                  "name" in column ? (
                    <div
                      key={column.header}
                      className="flex min-h-11 min-w-0 items-center font-heading text-base font-medium"
                    >
                      <RowName
                        name={column.name(row)}
                        linkClassName="flex min-h-11 min-w-0 items-center"
                      />
                    </div>
                  ) : null,
                )}
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {columns.map((column) => {
                    if (!("value" in column)) {
                      return null;
                    }
                    const cell = column.value(row);
                    return (
                      <div key={column.header} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">
                          {column.header}
                        </dt>
                        <dd
                          className={cn(
                            "break-words",
                            cell.negative && NEGATIVE_CLASS,
                          )}
                        >
                          {cell.content}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10 md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border">
              {columns.map((column) => {
                const link =
                  column.sort === undefined
                    ? null
                    : reportSortHeaderLink(config, params, {
                        sort: column.sort,
                        kind: column.kind,
                      });
                const Icon = params.order === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={column.header}
                    scope="col"
                    aria-sort={link?.ariaSort}
                    className={cn(
                      "whitespace-nowrap px-2 py-1 text-left font-medium text-muted-foreground",
                      isNumeric(column.kind) && "text-right",
                    )}
                  >
                    {link === null ? (
                      column.header
                    ) : (
                      <a
                        href={link.href}
                        className={cn(
                          LINK_CLASS,
                          "inline-flex min-h-8 items-center gap-1",
                          link.active && "text-foreground",
                        )}
                      >
                        {column.header}
                        {link.active ? (
                          <Icon aria-hidden className="size-3.5" />
                        ) : null}
                      </a>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-border last:border-0"
              >
                {columns.map((column) => {
                  if ("name" in column) {
                    // `w-full max-w-0`: o nome fica com a sobra e trunca.
                    return (
                      <th
                        key={column.header}
                        scope="row"
                        className="w-full max-w-0 px-2 py-2.5 text-left font-medium"
                      >
                        <RowName
                          name={column.name(row)}
                          linkClassName="min-w-0 truncate"
                        />
                      </th>
                    );
                  }
                  const cell = column.value(row);
                  return (
                    <td
                      key={column.header}
                      className={cn(
                        "whitespace-nowrap px-2 py-2.5",
                        isNumeric(column.kind) && "text-right tabular-nums",
                        cell.negative && NEGATIVE_CLASS,
                      )}
                    >
                      {cell.content}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

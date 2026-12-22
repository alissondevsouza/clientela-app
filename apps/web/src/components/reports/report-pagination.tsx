// Paginação por links (RF-33): Anterior/Próxima, "Página X de Y" e a contagem.

import { buttonVariants } from "@/components/ui/button";
import type { ReportPagination as Pagination } from "@/lib/reports-params";
import { cn } from "@/lib/utils";

const PREVIOUS_LABEL = "Anterior";
const NEXT_LABEL = "Próxima";

const pageButtonClass = cn(
  buttonVariants({ variant: "outline" }),
  "h-11 md:h-8",
);

function PageButton({ href, label }: { href: string | null; label: string }) {
  return href === null ? (
    <span
      aria-disabled="true"
      className={cn(pageButtonClass, "pointer-events-none opacity-50")}
    >
      {label}
    </span>
  ) : (
    <a href={href} className={pageButtonClass}>
      {label}
    </a>
  );
}

export function ReportPagination({
  pagination,
  countText,
}: {
  pagination: Pagination;
  countText: string;
}) {
  return (
    <nav
      aria-label="Paginação"
      className="flex items-center justify-between gap-3"
    >
      <PageButton href={pagination.previousHref} label={PREVIOUS_LABEL} />
      <div className="flex flex-col items-center text-sm text-muted-foreground">
        <span>{pagination.pageText}</span>
        <span>{countText}</span>
      </div>
      <PageButton href={pagination.nextHref} label={NEXT_LABEL} />
    </nav>
  );
}

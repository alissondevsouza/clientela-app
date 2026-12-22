// Estados vazios (RF-37): do período (com "Registrar venda") ou da busca (com
// "Limpar busca").

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ReportEmptyStateProps = {
  text: string;
  actionLabel: string;
  actionHref: string;
};

export function ReportEmptyState({
  text,
  actionLabel,
  actionHref,
}: ReportEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <p className="max-w-full font-medium break-words">{text}</p>
      <a
        href={actionHref}
        className={cn(buttonVariants({ variant: "outline" }), "h-11 md:h-8")}
      >
        {actionLabel}
      </a>
    </div>
  );
}

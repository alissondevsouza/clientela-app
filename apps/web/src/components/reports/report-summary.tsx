// Totais do conjunto filtrado inteiro (RF-06/RF-33), acima da lista.

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const SUMMARY_LABEL = "Totais do período";

export type ReportSummaryItem = {
  label: string;
  value: string;
  negative?: boolean;
};

export function ReportSummary({
  items,
}: {
  items: readonly ReportSummaryItem[];
}) {
  return (
    <ul
      aria-label={SUMMARY_LABEL}
      className="grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3"
    >
      {items.map((item) => (
        <li key={item.label} className="min-w-0">
          <Card size="sm" className="h-full">
            <CardContent className="flex flex-col gap-1">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p
                className={cn(
                  "font-heading text-lg font-semibold break-words",
                  item.negative && "text-destructive",
                )}
              >
                {item.value}
              </p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

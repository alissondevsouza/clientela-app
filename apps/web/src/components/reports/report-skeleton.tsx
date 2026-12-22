// Skeleton compartilhado dos `loading.tsx` dos relatórios (RF-37): filtros,
// totais e linhas, proporcional ao layout real.

const LOADING_TEXT = "Carregando…";
const SHORTCUT_KEYS = ["a1", "a2", "a3", "a4", "a5"] as const;
const FIELD_KEYS = ["f1", "f2", "f3", "f4"] as const;
const SUMMARY_KEYS = ["s1", "s2", "s3", "s4"] as const;
const ROW_KEYS = ["r1", "r2", "r3", "r4"] as const;

export function ReportSkeleton() {
  return (
    <div>
      <span className="sr-only">{LOADING_TEXT}</span>
      <div aria-hidden className="flex flex-col gap-6">
        <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />

        <div className="flex flex-wrap gap-2">
          {SHORTCUT_KEYS.map((key) => (
            <div
              key={key}
              className="h-11 w-24 animate-pulse rounded-lg bg-muted md:h-8"
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          {FIELD_KEYS.map((key) => (
            <div
              key={key}
              className="h-11 animate-pulse rounded-lg bg-muted md:h-8"
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SUMMARY_KEYS.map((key) => (
            <div key={key} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>

        <div className="flex flex-col gap-3">
          {ROW_KEYS.map((key) => (
            <div
              key={key}
              className="h-32 animate-pulse rounded-xl bg-muted md:h-12"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

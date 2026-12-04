import type { ReactNode } from "react";
import { catalogFontVariables } from "@/components/catalog/fonts";
import { cn } from "@/lib/utils";

// `leading-[normal]`: o preflight põe 1.5 no html; a referência usa `normal`.
export default function CatalogLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-catalog-root
      className={cn(
        catalogFontVariables,
        "bg-catalog-blush font-catalog-sans leading-[normal] text-catalog-ink",
      )}
    >
      {children}
    </div>
  );
}

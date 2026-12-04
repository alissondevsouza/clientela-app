"use client";

import { cn } from "@/lib/utils";
import { useToastState } from "./cart-provider";

// Única região aria-live da página, sempre montada no nível da página (fora de
// qualquer popup): `fixed` e z acima dos sheets (z-50). O Dialog modal exclui
// regiões aria-live do aria-hidden que aplica ao resto da página (RF-15).
export function CatalogToast() {
  const { text, visible, id } = useToastState();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        "pointer-events-none fixed bottom-[26px] left-1/2 z-[70] -translate-x-1/2 rounded-[22px] bg-catalog-olive px-[18px] py-[10px] text-[13px] text-white opacity-0 transition-opacity duration-[250ms] motion-reduce:transition-none",
        visible && "opacity-100",
      )}
    >
      {text ? <span key={id}>{text}</span> : null}
    </div>
  );
}

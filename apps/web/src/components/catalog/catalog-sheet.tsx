"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { catalogFontVariables } from "./fonts";
import { CATALOG_FOCUS_RING } from "./styles";

type CatalogSheetProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  // Entrada/saída deslizando da esquerda até o centro (sheet do pedido): deixa
  // claro para a cliente que o kit foi para o pedido e onde ela finaliza.
  slideFromLeft?: boolean;
};

// Base UI marca o popup com data-starting-style/data-ending-style na entrada e
// na saída; a transição é de `translate` (Tailwind v4 usa a propriedade própria).
const SLIDE_POPUP_CLASS =
  "transition-[translate] duration-300 ease-out data-[starting-style]:-translate-x-[100vw] data-[ending-style]:-translate-x-[100vw] motion-reduce:transition-none";
const SLIDE_BACKDROP_CLASS =
  "transition-opacity duration-300 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 motion-reduce:transition-none";

// Conteúdo de um sheet (Dialog do Base UI): colado na base abaixo de 700px,
// modal centralizado a partir de 700px. O Portal monta em document.body, fora
// do wrapper do catálogo — por isso o popup reaplica fontes, cor e line-height.
// `88dvh` (não `vh`) para não cortar sob a barra do navegador no celular.
export function CatalogSheet({
  title,
  subtitle,
  children,
  slideFromLeft = false,
}: CatalogSheetProps) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-[rgba(40,45,35,.55)]",
          slideFromLeft && SLIDE_BACKDROP_CLASS,
        )}
      />
      <Dialog.Popup
        className={cn(
          catalogFontVariables,
          "fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-[520px] overflow-auto rounded-t-[22px] border-t-4 border-catalog-gold bg-catalog-blush p-[18px] font-catalog-sans leading-[normal] text-catalog-ink antialiased",
          "min-[700px]:top-0 min-[700px]:my-auto min-[700px]:h-fit min-[700px]:rounded-[22px]",
          slideFromLeft && SLIDE_POPUP_CLASS,
        )}
      >
        <Dialog.Close
          aria-label="Fechar"
          className={cn(
            "float-right cursor-pointer border-0 bg-transparent text-[26px] leading-none text-catalog-olive",
            CATALOG_FOCUS_RING,
          )}
        >
          ×
        </Dialog.Close>
        <Dialog.Title
          // biome-ignore lint/a11y/useHeadingContent: o Dialog.Title injeta os children no h3 do render
          render={<h3 />}
          className="mb-1 font-catalog-serif text-[26px] font-bold text-catalog-olive"
        >
          {title}
        </Dialog.Title>
        {subtitle ? (
          <Dialog.Description render={<div />} className="text-[12px]">
            {subtitle}
          </Dialog.Description>
        ) : null}
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  );
}

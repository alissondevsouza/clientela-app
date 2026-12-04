"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState } from "react";
import type {
  GiftKit,
  GiftPick,
  Swatch as SwatchData,
} from "@/content/gift-catalog";
import { cn } from "@/lib/utils";
import { CatalogSheet } from "./catalog-sheet";
import { CATALOG_ADD_BUTTON_CLASS, CATALOG_FOCUS_RING } from "./styles";
import { Swatch } from "./swatch";

type ColorPickerSheetProps = {
  kit: GiftKit;
  pick: GiftPick;
  // Cor já aplicada ao card (vem marcada ao reabrir).
  applied: SwatchData | undefined;
  onApply: (swatchName: string) => void;
};

// Marcar ≠ aplicar (RF-20): a marcação vive em `pending`; só "Confirmar" a
// aplica ao card. Fechar por ×, Esc ou fundo descarta.
export function ColorPickerSheet({
  kit,
  pick,
  applied,
  onApply,
}: ColorPickerSheetProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | undefined>(undefined);

  function handleOpenChange(next: boolean) {
    if (next) {
      setPending(applied?.name);
    }
    setOpen(next);
  }

  function handleConfirm() {
    if (pending !== undefined) {
      onApply(pending);
    }
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger
        aria-label={applied ? `${pick.label}: ${applied.name}` : undefined}
        className={cn(
          "flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-dashed border-catalog-gold bg-catalog-blush px-[10px] py-2 text-left text-[12.5px] text-catalog-olive",
          CATALOG_FOCUS_RING,
        )}
      >
        <Swatch
          swatch={applied ?? null}
          sizes="22px"
          className="size-[22px] bg-[#eee]"
        />
        <span>
          {applied
            ? `${applied.name}${applied.finish ? ` · ${applied.finish}` : ""}`
            : `Escolher: ${pick.label}`}
        </span>
      </Dialog.Trigger>
      <CatalogSheet title={pick.label} subtitle={kit.name}>
        <div className="my-3 grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-x-[6px] gap-y-3">
          {pick.swatches.map((swatch: SwatchData) => (
            <button
              key={swatch.name}
              type="button"
              aria-pressed={swatch.name === pending}
              onClick={() => setPending(swatch.name)}
              className={cn(
                "cursor-pointer rounded-[12px] border-0 bg-transparent p-1 text-center text-[10.5px] text-catalog-olive aria-pressed:bg-white aria-pressed:outline-2 aria-pressed:outline-catalog-olive",
                CATALOG_FOCUS_RING,
              )}
            >
              <Swatch
                swatch={swatch}
                sizes="54px"
                className="mx-auto mb-1 size-[54px]"
              />
              {swatch.name}
              {swatch.finish ? (
                <em className="block text-[9.5px] text-catalog-gold-dark italic">
                  {swatch.finish}
                </em>
              ) : null}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleConfirm}
          className={cn(CATALOG_ADD_BUTTON_CLASS, "w-full")}
        >
          Confirmar
        </button>
      </CatalogSheet>
    </Dialog.Root>
  );
}

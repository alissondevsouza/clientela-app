"use client";

import { Dialog } from "@base-ui/react/dialog";
import { GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";
import { useCart } from "./cart-provider";
import { CartSheet } from "./cart-sheet";
import { CATALOG_FOCUS_RING } from "./styles";

const { brand } = GIFT_CATALOG_CONTENT;

export function CatalogTopBar() {
  const { totals, isCartOpen, setCartOpen } = useCart();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-catalog-gold bg-[rgba(255,244,242,.94)] px-4 py-[10px] backdrop-blur-[8px]">
      <div className="text-[11px] font-semibold tracking-[.22em] text-catalog-gold-dark">
        {brand.eyebrow}
        <b className="block font-catalog-serif text-[18px] tracking-[0] text-catalog-olive">
          {brand.name}
        </b>
      </div>
      <Dialog.Root open={isCartOpen} onOpenChange={setCartOpen}>
        <Dialog.Trigger
          className={`flex cursor-pointer items-center gap-2 rounded-[22px] border-0 bg-catalog-olive px-4 py-[9px] text-[13px] font-semibold text-white ${CATALOG_FOCUS_RING}`}
        >
          🛍 Meu pedido{" "}
          <span className="rounded-[12px] bg-catalog-gold px-2 py-px text-[12px]">
            {totals.itemCount}
          </span>
        </Dialog.Trigger>
        <CartSheet />
      </Dialog.Root>
    </header>
  );
}

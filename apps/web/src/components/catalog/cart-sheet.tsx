"use client";

import { Dialog } from "@base-ui/react/dialog";
import Image from "next/image";
import { useMemo } from "react";
import { GIFT_KITS, type GiftKit } from "@/content/gift-catalog";
import {
  type CartLine,
  lineKeyOf,
  MAX_LINE_QUANTITY,
} from "@/lib/catalog/cart";
import { lineOptionTexts } from "@/lib/catalog/option-texts";
import { buildOrderMessage } from "@/lib/catalog/order-message";
import { formatBRL } from "@/lib/format";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { useCart } from "./cart-provider";
import { CatalogSheet } from "./catalog-sheet";
import { CATALOG_FOCUS_RING } from "./styles";

const EMPTY_MESSAGE =
  "Seu pedido está vazio. Adicione um presente do catálogo.";

const QTY_BUTTON_CLASS = `h-[26px] w-[26px] cursor-pointer rounded-full border border-catalog-gold bg-white text-[15px] leading-none text-catalog-olive disabled:cursor-not-allowed disabled:opacity-50 ${CATALOG_FOCUS_RING}`;
const MINI_BUTTON_CLASS = `mt-2 w-full cursor-pointer rounded-[22px] border border-catalog-gold bg-white p-[10px] text-[13px] text-catalog-olive disabled:cursor-not-allowed disabled:opacity-60 ${CATALOG_FOCUS_RING}`;
const WHATSAPP_LINK_CLASS =
  "block rounded-[24px] p-[14px] text-center text-[15px] font-semibold text-white no-underline";

type CartLineItemProps = {
  kit: GiftKit;
  line: CartLine;
};

function CartLineItem({ kit, line }: CartLineItemProps) {
  const { incrementCartLine, decrementCartLine } = useCart();
  const lineKey = lineKeyOf(line);

  return (
    <div className="my-[10px] flex items-center gap-[10px] rounded-[14px] border border-catalog-gold bg-white px-3 py-[10px]">
      <Image
        src={kit.image.src}
        alt=""
        width={kit.image.width}
        height={kit.image.height}
        sizes="64px"
        className="h-10 w-16 flex-none rounded-lg object-cover"
      />
      <div className="flex-1 text-[12.5px] leading-[1.35]">
        <b className="block text-[14px] text-catalog-olive">{kit.name}</b>
        {lineOptionTexts(kit, line).map((text) => (
          <span key={text} className="block">
            {text}
          </span>
        ))}
        {formatBRL(kit.priceCents)}
      </div>
      <div className="flex items-center gap-[6px]">
        <button
          type="button"
          aria-label={`Diminuir ${kit.name}`}
          onClick={() => decrementCartLine(lineKey)}
          className={QTY_BUTTON_CLASS}
        >
          −
        </button>
        <span>{line.quantity}</span>
        <button
          type="button"
          aria-label={`Aumentar ${kit.name}`}
          disabled={line.quantity >= MAX_LINE_QUANTITY}
          onClick={() => incrementCartLine(lineKey)}
          className={QTY_BUTTON_CLASS}
        >
          +
        </button>
      </div>
    </div>
  );
}

export function CartSheet() {
  const { cart, totals, whatsappPhone, clearCart } = useCart();
  const isEmpty = cart.length === 0;

  const message = useMemo(() => buildOrderMessage(cart, GIFT_KITS), [cart]);
  const whatsappUrl = isEmpty
    ? null
    : buildWhatsAppUrl({ phone: whatsappPhone, message });

  return (
    <CatalogSheet title="Meu pedido" slideFromLeft>
      <div>
        {isEmpty ? (
          <div className="p-[30px] text-center text-[14px]">
            {EMPTY_MESSAGE}
          </div>
        ) : null}
        {cart.map((line) => {
          const kit = GIFT_KITS.find(
            (candidate) => candidate.id === line.kitId,
          );
          return kit ? (
            <CartLineItem key={lineKeyOf(line)} kit={kit} line={line} />
          ) : null;
        })}
      </div>
      <div className="my-3 rounded-[16px] bg-catalog-olive px-4 py-[14px] text-[13px] text-white">
        Total do pedido
        <b className="block text-[24px]">{formatBRL(totals.totalCents)}</b>
        {totals.savingsCents > 0 ? (
          <span className="text-catalog-cream">
            Você economiza {formatBRL(totals.savingsCents)} nos kits
          </span>
        ) : null}
      </div>
      {whatsappUrl ? (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${WHATSAPP_LINK_CLASS} bg-catalog-whatsapp ${CATALOG_FOCUS_RING}`}
        >
          Enviar pedido pelo WhatsApp
        </a>
      ) : (
        <button
          type="button"
          disabled
          className={`${WHATSAPP_LINK_CLASS} w-full cursor-not-allowed bg-[#aaa]`}
        >
          Enviar pedido pelo WhatsApp
        </button>
      )}
      <Dialog.Close className={MINI_BUTTON_CLASS}>
        Continuar comprando
      </Dialog.Close>
      <div className="mt-2 text-center text-[11.5px]">
        Nada é cobrado aqui: eu confirmo disponibilidade, prazo e pagamento pelo
        WhatsApp.
      </div>
      <button
        type="button"
        onClick={clearCart}
        className={`${MINI_BUTTON_CLASS} border-dashed`}
      >
        Limpar pedido
      </button>
    </CatalogSheet>
  );
}

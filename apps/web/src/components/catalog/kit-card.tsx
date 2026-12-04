"use client";

import Image from "next/image";
import { GIFT_CATALOG_CONTENT, type GiftKit } from "@/content/gift-catalog";
import { formatBRL } from "@/lib/format";
import { useCart } from "./cart-provider";
import { ColorPickerSheet } from "./color-picker-sheet";
import { CATALOG_ADD_BUTTON_CLASS, CATALOG_FOCUS_RING } from "./styles";

type KitCardProps = {
  kit: GiftKit;
};

export function KitCard({ kit }: KitCardProps) {
  const { selectionsFor, setSelection, addToCart } = useCart();
  const selections = selectionsFor(kit);
  const select = kit.select;
  const selectId = `kit-select-${kit.id}`;
  const noteId = `kit-note-${kit.id}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border-[1.5px] border-catalog-gold bg-white [box-shadow:0_4px_0_var(--color-catalog-sand)]">
      {/* aspect-ratio é só o mínimo: foto mais alta que 1.63 aparece inteira e
          o card cresce (igual à referência); foto mais larga é coberta. */}
      <div className="relative aspect-[1.63] bg-[#FFFCF5]">
        <Image
          src={kit.image.src}
          alt={kit.name}
          width={kit.image.width}
          height={kit.image.height}
          sizes="(min-width: 700px) 320px, 100vw"
          className="block h-full w-full object-cover"
        />
        {kit.tag ? (
          <div className="absolute top-[10px] right-[10px] rounded-[10px] bg-catalog-gold px-[10px] py-[3px] text-[10px] font-semibold tracking-[.04em] text-white">
            {kit.tag}
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-[6px] px-4 pt-[14px] pb-4">
        <h3 className="font-catalog-serif text-[24px] font-bold text-catalog-olive">
          {kit.name}
        </h3>
        <ul className="text-[13px]">
          {kit.items.map((item) => (
            <li
              key={item}
              className="before:mr-2 before:align-[2px] before:text-[8px] before:text-catalog-gold before:content-['◆']"
            >
              {item}
            </li>
          ))}
        </ul>
        {kit.note && !select ? (
          <div className="text-[11px] text-catalog-gold-dark">{kit.note}</div>
        ) : null}
        {select ? (
          <div className="mt-[2px] flex flex-wrap items-center gap-[6px] text-[12px]">
            <div className="w-full">
              <label
                htmlFor={selectId}
                className="font-semibold text-catalog-olive"
              >
                {select.label}
              </label>
              {kit.note ? (
                <span id={noteId} className="text-catalog-gold-dark">
                  {" · "}
                  {kit.note}
                </span>
              ) : null}
            </div>
            <select
              id={selectId}
              aria-describedby={kit.note ? noteId : undefined}
              value={selections[select.label]}
              onChange={(event) =>
                setSelection(kit.id, select.label, event.target.value)
              }
              className={`w-full rounded-[10px] border border-catalog-gold bg-white p-2 text-[13px] text-catalog-olive ${CATALOG_FOCUS_RING}`}
            >
              {select.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {(kit.picks ?? []).map((pick) => (
          <div
            key={pick.label}
            className="mt-[2px] flex flex-wrap items-center gap-[6px] text-[12px]"
          >
            <ColorPickerSheet
              kit={kit}
              pick={pick}
              applied={pick.swatches.find(
                (swatch) => swatch.name === selections[pick.label],
              )}
              onApply={(name) => setSelection(kit.id, pick.label, name)}
            />
          </div>
        ))}
        <div className="mt-auto flex items-center gap-3 pt-2">
          <div className="rounded-[24px] bg-catalog-olive px-4 py-2 text-[18px] font-bold whitespace-nowrap text-white">
            {formatBRL(kit.priceCents)}
          </div>
          <div className="text-[11px] leading-[1.35]">
            {kit.originalPriceCents === undefined ? (
              <b className="font-semibold text-catalog-gold-dark">
                {GIFT_CATALOG_CONTENT.catalogSection.noDiscountLabel}
              </b>
            ) : (
              <>
                <s className="block">de {formatBRL(kit.originalPriceCents)}</s>
                <b className="font-semibold text-catalog-gold-dark">
                  economize {formatBRL(kit.originalPriceCents - kit.priceCents)}
                </b>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => addToCart(kit)}
          className={CATALOG_ADD_BUTTON_CLASS}
        >
          Adicionar ao pedido
        </button>
      </div>
    </article>
  );
}

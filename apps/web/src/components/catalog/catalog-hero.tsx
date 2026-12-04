import Image from "next/image";
import { COVER_IMAGE, GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";
import { formatBRL } from "@/lib/format";
import { CATALOG_CTA_CLASS } from "./styles";

const { hero } = GIFT_CATALOG_CONTENT;

// Letra a letra só visualmente (letter-spacing): o HTML tem "NATAL ROSA" sem
// espaços entre as letras para não ser lido letra a letra (RF-21c).
export function CatalogHero() {
  return (
    <section className="border-b-4 border-catalog-gold bg-catalog-pink px-4 pt-[34px] pb-7 text-center">
      <small className="-mr-[.57em] [word-spacing:.05em] text-[11px] font-semibold tracking-[.87em] text-catalog-gold-dark">
        {hero.eyebrow}
      </small>
      <h1 className="mt-[10px] mb-[6px] font-catalog-serif text-[length:clamp(38px,9vw,64px)] leading-[1.02] font-bold text-catalog-olive">
        {hero.titleLines[0]}
        <br />
        <em className="text-catalog-rose italic">{hero.titleLines[1]}</em>
      </h1>
      <p className="mx-auto mb-[18px] max-w-[420px] text-[14px]">
        {hero.description}
      </p>
      <div className="mx-auto max-w-[760px] overflow-hidden rounded-[22px] border-[5px] border-catalog-gold [box-shadow:0_8px_0_var(--color-catalog-sand)]">
        <Image
          src={COVER_IMAGE.src}
          alt={hero.coverAlt}
          width={COVER_IMAGE.width}
          height={COVER_IMAGE.height}
          sizes="(min-width: 800px) 750px, calc(100vw - 42px)"
          preload
          className="w-full"
        />
      </div>
      <div className="mt-[18px] inline-block rounded-[50px] border-4 border-catalog-gold bg-catalog-olive px-[26px] py-[10px] text-[12px] text-white">
        {hero.badge.prefix}
        <b className="block text-[22px]">
          {formatBRL(hero.badge.fromPriceCents)}
        </b>
        {hero.badge.suffix}
      </div>
      <br />
      <a href="#catalogo" className={CATALOG_CTA_CLASS}>
        {hero.ctaLabel}
      </a>
    </section>
  );
}

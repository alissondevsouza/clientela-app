import Image from "next/image";
import { CONSULTANT_IMAGE, GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";

const { about } = GIFT_CATALOG_CONTENT;

export function CatalogAbout() {
  return (
    <section className="mx-auto grid max-w-[860px] grid-cols-[200px_1fr] items-center gap-[22px] px-4 py-[30px] max-[560px]:grid-cols-1">
      <Image
        src={CONSULTANT_IMAGE.src}
        alt={about.imageAlt}
        width={CONSULTANT_IMAGE.width}
        height={CONSULTANT_IMAGE.height}
        sizes="(max-width: 560px) 220px, 200px"
        className="aspect-[4/5] w-full rounded-[20px] border-4 border-catalog-gold object-cover [box-shadow:0_6px_0_var(--color-catalog-sand)] max-[560px]:mx-auto max-[560px]:max-w-[220px]"
      />
      <div>
        <h2 className="font-catalog-serif text-[30px] font-bold text-catalog-olive">
          {about.title}
        </h2>
        <div className="text-[12px] font-semibold text-catalog-gold-dark">
          {about.role}
        </div>
        <p className="my-2 text-[14px] leading-[1.65]">{about.text}</p>
        <div className="mt-[10px] flex flex-wrap gap-2">
          {about.pills.map((pill) => (
            <span
              key={pill}
              className="rounded-[20px] border border-catalog-gold bg-white px-3 py-[6px] text-[12px] font-medium text-catalog-olive"
            >
              {pill}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

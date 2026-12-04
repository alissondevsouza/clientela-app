import {
  COLOR_GUIDE_SECTIONS,
  GIFT_CATALOG_CONTENT,
} from "@/content/gift-catalog";
import {
  CATALOG_SECTION_CLASS,
  CATALOG_SECTION_TITLE_CLASS,
  CATALOG_SUBTITLE_CLASS,
} from "./styles";
import { Swatch } from "./swatch";

const { colorGuide } = GIFT_CATALOG_CONTENT;

export function ColorGuide() {
  return (
    <section
      id="cores"
      className="mt-[10px] border-t-4 border-catalog-gold bg-catalog-pink pt-[30px] pb-[34px]"
    >
      <div className={CATALOG_SECTION_CLASS}>
        <h2 className={CATALOG_SECTION_TITLE_CLASS}>{colorGuide.title}</h2>
        <div className={`${CATALOG_SUBTITLE_CLASS} mt-[2px] mb-[14px]`}>
          {colorGuide.subtitle}
        </div>
        <div className="mx-auto max-w-[960px] rounded-[18px] border-[1.5px] border-catalog-gold bg-white p-4">
          {COLOR_GUIDE_SECTIONS.map((section) => (
            <div key={section.id}>
              <div className="mt-[6px] text-[14px] font-semibold text-catalog-olive">
                {section.title}{" "}
                <small className="text-[length:smaller] font-medium text-catalog-gold-dark">
                  · {section.subtitle}
                </small>
              </div>
              <div className="mt-[10px] mb-[18px] grid grid-cols-[repeat(auto-fill,minmax(78px,1fr))] gap-x-2 gap-y-3">
                {section.swatches.map((swatch) => (
                  <div
                    key={swatch.name}
                    className="text-center text-[10.5px] leading-[1.25] text-catalog-olive"
                  >
                    <Swatch
                      swatch={swatch}
                      sizes="52px"
                      className="mx-auto mb-1 size-[52px] [box-shadow:0_2px_0_var(--color-catalog-sand)]"
                    />
                    {swatch.name}
                    {swatch.finish ? (
                      <em className="block text-[9.5px] text-catalog-gold-dark italic">
                        {swatch.finish}
                      </em>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

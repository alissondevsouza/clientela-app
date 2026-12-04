import { GIFT_CATALOG_CONTENT } from "@/content/gift-catalog";
import { KitBrowser } from "./kit-browser";
import {
  CATALOG_SECTION_CLASS,
  CATALOG_SECTION_TITLE_CLASS,
  CATALOG_SUBTITLE_CLASS,
} from "./styles";

const { catalogSection } = GIFT_CATALOG_CONTENT;

// `scroll-mt`: a âncora #catalogo não fica escondida sob a barra fixa (RF-21b).
export function CatalogSection() {
  return (
    <section
      id="catalogo"
      className={`${CATALOG_SECTION_CLASS} scroll-mt-[96px] pt-[10px]`}
    >
      <h2 className={CATALOG_SECTION_TITLE_CLASS}>{catalogSection.title}</h2>
      <div className={`${CATALOG_SUBTITLE_CLASS} mt-[2px] mb-[14px]`}>
        {catalogSection.subtitle}
      </div>
      <KitBrowser />
    </section>
  );
}

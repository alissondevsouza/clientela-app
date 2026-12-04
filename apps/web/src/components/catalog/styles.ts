// Classes compartilhadas do catálogo (traduzidas 1:1 da referência).

export const CATALOG_FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-catalog-rose";

// `.cta` da referência: link-botão rosa (hero e caixa de contato).
export const CATALOG_CTA_CLASS = `mx-1.5 mt-4 inline-block rounded-[26px] bg-catalog-rose px-6 py-3 text-[14px] font-semibold text-white no-underline ${CATALOG_FOCUS_RING}`;

// `.add` da referência: botão rosa de largura total (adicionar / confirmar).
export const CATALOG_ADD_BUTTON_CLASS = `mt-2 cursor-pointer rounded-[22px] border-0 bg-catalog-rose p-[11px] text-[14px] font-semibold text-white active:scale-[.98] ${CATALOG_FOCUS_RING}`;

// `.sec`: coluna central das seções de conteúdo (o padding-top varia: 10px, ou
// 0 dentro do guia de cores — por isso fica fora desta constante).
export const CATALOG_SECTION_CLASS = "mx-auto max-w-[1000px] px-4";

// `.sec h2`
export const CATALOG_SECTION_TITLE_CLASS =
  "font-catalog-serif text-[32px] font-bold text-center text-catalog-olive";

// `.sec .sub` (sem a margem, que varia entre as seções)
export const CATALOG_SUBTITLE_CLASS =
  "text-center font-catalog-serif text-[17px] italic text-catalog-rose";

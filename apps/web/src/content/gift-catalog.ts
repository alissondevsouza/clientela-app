// Conteúdo estático do catálogo de presentes "Natal Rosa" (LP-15). Fonte única
// para grade, guia de cores, carrinho e testes. Dinheiro sempre em centavos
// inteiros — a formatação (R$) é só na borda de exibição (`formatBRL`).

export type RgbColor = readonly [number, number, number];

export type SwatchFill =
  | { kind: "image"; src: string }
  | { kind: "color"; rgb: RgbColor };

export type Swatch = {
  name: string;
  finish?: string;
  fill: SwatchFill;
};

export type GiftImage = {
  src: string;
  width: number;
  height: number;
};

export type GiftCategoryId =
  | "makeup"
  | "fragrance"
  | "skincare"
  | "for-him"
  | "for-her";

export type GiftSelect = {
  label: string;
  options: readonly string[];
};

export type GiftPick = {
  label: string;
  swatches: readonly Swatch[];
};

export type GiftKit = {
  id: string;
  name: string;
  image: GiftImage;
  priceCents: number;
  originalPriceCents?: number;
  items: readonly string[];
  categories: readonly GiftCategoryId[];
  tag?: string;
  note?: string;
  select?: GiftSelect;
  picks?: readonly GiftPick[];
};

export type BudgetFilterId =
  | "all"
  | "up-to-80"
  | "80-to-100"
  | "100-to-150"
  | "above-150";
export type CategoryFilterId = "all" | GiftCategoryId;

export type BudgetFilter = { id: BudgetFilterId; label: string };
export type CategoryFilter = { id: CategoryFilterId; label: string };

export type ColorGuideSection = {
  id: string;
  title: string;
  subtitle: string;
  swatches: readonly Swatch[];
};

export const SWATCH_IMAGE_SIZE = 96;
export const COVER_IMAGE: GiftImage = {
  src: "/catalog/img/capa.jpg",
  width: 900,
  height: 520,
};
export const CONSULTANT_IMAGE: GiftImage = {
  src: "/catalog/img/lais.jpg",
  width: 700,
  height: 875,
};

const KIT_IMAGE_WIDTH = 900;
const KIT_IMAGE_HEIGHT_WIDE = 552;
const KIT_IMAGE_HEIGHT_TALL = 787;
const KIT_IMAGE_HEIGHT_FRAGRANCES = 518;

function kitImage(file: string, height: number): GiftImage {
  return {
    src: `/catalog/img/${file}.jpg`,
    width: KIT_IMAGE_WIDTH,
    height,
  };
}

function imageSwatch(name: string, file: string): Swatch {
  return { name, fill: { kind: "image", src: `/catalog/sw/${file}.jpg` } };
}

function imageSwatches(
  names: readonly string[],
  filePrefix: string,
): readonly Swatch[] {
  return names.map((name, index) => imageSwatch(name, `${filePrefix}${index}`));
}

function colorSwatch(name: string, rgb: RgbColor, finish?: string): Swatch {
  const fill: SwatchFill = { kind: "color", rgb };
  return finish ? { name, finish, fill } : { name, fill };
}

export const AT_PLAY_LIPSTICK_SWATCHES = imageSwatches(
  [
    "Taupe That",
    "Peach Party",
    "Almost Pink",
    "Desert Sunset",
    "Call Me Rose",
    "Raspberry Kiss",
    "I ♥ Lilac",
    "Berry Strong",
    "Chai Adore You",
    "Red Alert",
    "Red My Mind",
    "Brick My Heart",
  ],
  "atp",
);

export const CREAMY_LIPSTICK_SWATCHES = imageSwatches(
  [
    "Amber Suede",
    "Apple Berry",
    "Dusty Rose",
    "Frosted Rose",
    "Fuchsia",
    "Gingerbread",
    "Hibiscus",
    "Icy Peach",
    "Pink Passion",
    "Red",
    "Shell",
    "Tanned",
    "Toffee",
  ],
  "cre",
);

// mat1 não existe de propósito: os arquivos da paleta são mat0, mat2, mat3 e mat4.
export const MATTE_NUDE_LIPSTICK_SWATCHES: readonly Swatch[] = [
  imageSwatch("Belissimo Nude", "mat0"),
  imageSwatch("Favorito Nude", "mat2"),
  imageSwatch("Essenziale Nude", "mat3"),
  imageSwatch("Delicato Nude", "mat4"),
];

export const NUDE_LIP_LINER_SWATCHES: readonly Swatch[] = [
  colorSwatch("Auburn Nude", [146, 65, 56]),
  colorSwatch("Beige Nude", [190, 132, 116]),
];

export const LIP_GLOSS_SWATCHES: readonly Swatch[] = [
  colorSwatch("Tawny Nude", [130, 79, 64], "Cremoso"),
  colorSwatch("Fancy Coral", [235, 155, 141]),
  colorSwatch("Beach Bronze", [202, 149, 107], "Cintilante"),
  colorSwatch("Pink Ballerina", [223, 133, 148], "Perolado"),
  colorSwatch("Nude Blush", [227, 172, 146], "Cremoso"),
  colorSwatch("Unique Mauve", [171, 93, 89], "Cremoso"),
  colorSwatch("Sheer Illusion", [241, 198, 181], "Cintilante"),
];

export const EYE_PENCIL_SWATCHES: readonly Swatch[] = [
  colorSwatch("Matte Beige", [228, 203, 179]),
  colorSwatch("Matte Black", [49, 40, 43]),
];

export const BROW_PENCIL_SWATCHES: readonly Swatch[] = [
  colorSwatch("Cool Blonde", [142, 108, 84]),
  colorSwatch("True Brown", [92, 68, 58]),
];

export const FRAGRANCES = [
  "Amora & Baunilha",
  "Maçã & Amêndoa",
  "Lavanda & Coco",
] as const;

export const SKIN_TYPES = ["Pele mista/oleosa", "Pele normal/seca"] as const;

const FRAGRANCE_NOTE = "Sob encomenda";
const GIFT_WRAP_ITEM = "Embalagem de presente";
const LIMITED_EDITION_TAG = "EDIÇÃO LIMITADA";

export const GIFT_KITS: readonly GiftKit[] = [
  {
    id: "minienc",
    name: "Mini Encanto",
    image: kitImage("minienc", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 4290,
    items: ["Modern Charm Deo Colônia 10 ml", GIFT_WRAP_ITEM],
    categories: ["fragrance", "for-her"],
    tag: LIMITED_EDITION_TAG,
  },
  {
    id: "minimag",
    name: "Mini Magnético",
    image: kitImage("minimag", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 4290,
    items: ["Magnetic Passion Edge Deo Parfum 10 ml", GIFT_WRAP_ITEM],
    categories: ["fragrance", "for-him"],
    tag: LIMITED_EDITION_TAG,
  },
  {
    id: "corpo",
    name: "Corpo Perfumado",
    image: kitImage("corpo", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 4490,
    items: ["Hidratante Desodorante Corporal 200 g", GIFT_WRAP_ITEM],
    categories: ["skincare"],
    select: { label: "Fragrância", options: FRAGRANCES },
  },
  {
    id: "maos",
    name: "Mãos de Seda",
    image: kitImage("maos", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 4890,
    items: ["Deo Hidratante para as Mãos 85 g", GIFT_WRAP_ITEM],
    categories: ["skincare"],
    select: {
      label: "Versão",
      options: ["Satin Hands Citrus", "Satin Hands sem fragrância"],
    },
  },
  {
    id: "beijo",
    name: "Beijo Cremoso",
    image: kitImage("beijo", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 5790,
    items: ["Batom Cremoso", GIFT_WRAP_ITEM],
    categories: ["makeup"],
    picks: [{ label: "Cor do batom", swatches: CREAMY_LIPSTICK_SWATCHES }],
  },
  {
    id: "matte",
    name: "Boca Matte",
    image: kitImage("matte", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 6190,
    items: ["Batom Matte", GIFT_WRAP_ITEM],
    categories: ["makeup"],
    picks: [{ label: "Cor do batom", swatches: MATTE_NUDE_LIPSTICK_SWATCHES }],
  },
  {
    id: "delin",
    name: "Olhar Delineado",
    image: kitImage("delin", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 7180,
    items: ["Lápis para os Olhos At Play", "Lápis Duo de Sobrancelha At Play"],
    categories: ["makeup"],
    picks: [
      { label: "Lápis de olhos", swatches: EYE_PENCIL_SWATCHES },
      { label: "Lápis duo de sobrancelha", swatches: BROW_PENCIL_SWATCHES },
    ],
  },
  {
    id: "miniolhar",
    name: "Mini + Olhar",
    image: kitImage("miniolhar", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 7880,
    items: ["Modern Charm Deo Colônia 10 ml", "Lápis para os Olhos At Play"],
    categories: ["fragrance", "makeup", "for-her"],
    tag: LIMITED_EDITION_TAG,
    picks: [{ label: "Lápis de olhos", swatches: EYE_PENCIL_SWATCHES }],
  },
  {
    id: "mimo",
    name: "Mimo de Natal",
    image: kitImage("mimo", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 3990,
    originalPriceCents: 4990,
    items: ["Batom líquido matte At Play"],
    categories: ["makeup"],
    tag: "MAIS ACESSÍVEL",
    picks: [{ label: "Cor do batom", swatches: AT_PLAY_LIPSTICK_SWATCHES }],
  },
  {
    id: "dupla",
    name: "Dupla Encantadora",
    image: kitImage("dupla", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 7990,
    originalPriceCents: 8980,
    items: ["Batom líquido matte", "Esponja"],
    categories: ["makeup"],
    picks: [{ label: "Cor do batom", swatches: AT_PLAY_LIPSTICK_SWATCHES }],
  },
  {
    id: "carinho",
    name: "Carinho Especial",
    image: kitImage("carinho", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 8990,
    originalPriceCents: 10680,
    items: ["Batom cremoso", "Creme para mãos Satin Citrus"],
    categories: ["makeup", "skincare"],
    picks: [{ label: "Cor do batom", swatches: CREAMY_LIPSTICK_SWATCHES }],
  },
  {
    id: "boca",
    name: "Boca de Diva",
    image: kitImage("boca", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 8990,
    originalPriceCents: 10080,
    items: ["Batom matte nude", "Lápis labial nude"],
    categories: ["makeup"],
    picks: [
      { label: "Cor do batom nude", swatches: MATTE_NUDE_LIPSTICK_SWATCHES },
      { label: "Lápis labial", swatches: NUDE_LIP_LINER_SWATCHES },
    ],
  },
  {
    id: "toque",
    name: "Toque de Seda",
    image: kitImage("toque", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 9290,
    originalPriceCents: 10380,
    items: [
      "Bálsamo para lábios",
      "Deo hidratante para mãos",
      "Sacola de presente",
    ],
    categories: ["skincare"],
    tag: "AMIGO SECRETO",
  },
  {
    id: "banho",
    name: "Banho Perfumado",
    image: kitImage("fragrancias", KIT_IMAGE_HEIGHT_FRAGRANCES),
    priceCents: 9690,
    originalPriceCents: 10780,
    items: ["Spray corporal", "Gel de limpeza"],
    categories: ["skincare"],
    select: { label: "Fragrância", options: FRAGRANCES.slice(0, 2) },
    note: FRAGRANCE_NOTE,
  },
  {
    id: "encanto",
    name: "Encanto Perfumado",
    image: kitImage("fragrancias", KIT_IMAGE_HEIGHT_FRAGRANCES),
    priceCents: 9990,
    originalPriceCents: 10780,
    items: ["Spray corporal", "Hidratante corporal"],
    categories: ["skincare"],
    select: { label: "Fragrância", options: FRAGRANCES },
    note: FRAGRANCE_NOTE,
  },
  {
    id: "embrace",
    name: "Embrace para Ele",
    image: kitImage("embrace", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 10990,
    originalPriceCents: 12990,
    items: ["Deo Colônia 60 ml", "Sacola de presente"],
    categories: ["fragrance", "for-him"],
  },
  {
    id: "pele",
    name: "Pele Perfeita",
    image: kitImage("pele", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 10990,
    originalPriceCents: 12980,
    items: ["Pó translúcido", "Esponja"],
    categories: ["makeup"],
  },
  {
    id: "hidrat",
    name: "Hidratação Profunda",
    image: kitImage("hidrat", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 12990,
    originalPriceCents: 14480,
    items: [
      "Gel de limpeza Karité",
      "Loção hidratante Karité",
      "Sacola de presente",
    ],
    categories: ["skincare"],
  },
  {
    id: "ele",
    name: "Para ele · Authentic Hero",
    image: kitImage("ele", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 13190,
    originalPriceCents: 14690,
    items: ["Authentic Hero", "Sacola de presente"],
    categories: ["fragrance", "for-him"],
  },
  {
    id: "olhar",
    name: "Olhar Poderoso",
    image: kitImage("olhar", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 13990,
    originalPriceCents: 16170,
    items: ["Máscara Lash Intensity", "2 lápis At Play (olhos e sobrancelhas)"],
    categories: ["makeup"],
    picks: [
      { label: "Lápis de olhos", swatches: EYE_PENCIL_SWATCHES },
      { label: "Lápis duo de sobrancelha", swatches: BROW_PENCIL_SWATCHES },
    ],
  },
  {
    id: "labios",
    name: "Lábios de Luxo",
    image: kitImage("labios", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 13990,
    originalPriceCents: 16070,
    items: ["Lábios de Seda", "Brilho labial Unlimited"],
    categories: ["makeup"],
    picks: [{ label: "Cor do brilho", swatches: LIP_GLOSS_SWATCHES }],
  },
  {
    id: "ritual",
    name: "Ritual de Limpeza",
    image: kitImage("ritual", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 13990,
    originalPriceCents: 15880,
    items: ["Demaquilante", "Água micelar"],
    categories: ["skincare"],
  },
  {
    id: "autocuid",
    name: "Ritual de Autocuidado",
    image: kitImage("fragrancias", KIT_IMAGE_HEIGHT_FRAGRANCES),
    priceCents: 13990,
    originalPriceCents: 14970,
    items: ["Spray corporal", "Hidratante corporal", "Gel de limpeza"],
    categories: ["skincare"],
    tag: "KIT COMPLETO",
    select: { label: "Fragrância", options: FRAGRANCES },
    note: FRAGRANCE_NOTE,
  },
  {
    id: "tw",
    name: "Kit Básico TimeWise",
    image: kitImage("tw", KIT_IMAGE_HEIGHT_TALL),
    priceCents: 15990,
    originalPriceCents: 18980,
    items: ["Gel ou creme de limpeza 4 em 1", "Hidratante antioxidante"],
    categories: ["skincare"],
    select: { label: "Tipo de pele", options: SKIN_TYPES },
    note: "Sem sacola",
  },
  {
    id: "ela",
    name: "Para ela · Confidently You",
    image: kitImage("ela", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 17090,
    originalPriceCents: 18990,
    items: ["Confidently You", "Sacola de presente"],
    categories: ["fragrance", "for-her"],
  },
  {
    id: "tp",
    name: "True Passion L'Eau",
    image: kitImage("tp", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 17290,
    originalPriceCents: 19280,
    items: [
      "Deo Colônia 60 ml",
      "Lápis retrátil para olhos",
      "Sacola de presente",
    ],
    categories: ["fragrance", "for-her"],
  },
  {
    id: "hb",
    name: "Hello Brilliant",
    image: kitImage("hb", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 17490,
    originalPriceCents: 19580,
    items: [
      "Deo Colônia 50 ml",
      "Máscara Lash Intensity",
      "Sacola de presente",
    ],
    categories: ["fragrance", "for-her"],
  },
  {
    id: "joy",
    name: "Frescor e Proteção",
    image: kitImage("joy", KIT_IMAGE_HEIGHT_TALL),
    priceCents: 18490,
    originalPriceCents: 20680,
    items: [
      "Joy Emotion Scent Deo Parfum 50 ml",
      "Protetor solar FPS 50",
      "Sacola de presente",
    ],
    categories: ["fragrance", "for-her"],
  },
  {
    id: "upscale",
    name: "Upscale Black",
    image: kitImage("upscale", KIT_IMAGE_HEIGHT_WIDE),
    priceCents: 18990,
    originalPriceCents: 21580,
    items: [
      "Deo Colônia 75 ml",
      "Creme de barbear MKMen",
      "Sacola de presente",
    ],
    categories: ["fragrance", "for-him"],
  },
  {
    id: "mkmen",
    name: "Presente MKMen",
    image: kitImage("mkmen", KIT_IMAGE_HEIGHT_TALL),
    priceCents: 20590,
    originalPriceCents: 22970,
    items: [
      "Gel de limpeza facial",
      "Creme de barbear hidratante",
      "Hidratante facial",
      "Sacola de presente",
    ],
    categories: ["skincare", "for-him"],
  },
  {
    id: "prem",
    name: "Experiência Premium",
    image: kitImage("prem", KIT_IMAGE_HEIGHT_TALL),
    priceCents: 29990,
    originalPriceCents: 32690,
    items: ["TimeWise Avançado", "Voucher SPA Facial", "Sacola de presente"],
    categories: ["skincare"],
    tag: "PRESENTE PREMIUM",
    select: { label: "Tipo de pele", options: SKIN_TYPES },
  },
];

export const BUDGET_FILTERS: readonly BudgetFilter[] = [
  { id: "all", label: "Todos" },
  { id: "up-to-80", label: "Até R$ 80" },
  { id: "80-to-100", label: "R$ 80 a R$ 100" },
  { id: "100-to-150", label: "R$ 100 a R$ 150" },
  { id: "above-150", label: "Acima de R$ 150" },
];

export const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  { id: "all", label: "Tudo" },
  { id: "makeup", label: "Maquiagem" },
  { id: "fragrance", label: "Perfumaria" },
  { id: "skincare", label: "Autocuidado" },
  { id: "for-him", label: "Para ele" },
  { id: "for-her", label: "Para ela" },
];

export const COLOR_GUIDE_SECTIONS: readonly ColorGuideSection[] = [
  {
    id: "at-play-lipstick",
    title: "Batom Líquido Matte At Play",
    subtitle: "Mimo de Natal · Dupla Encantadora",
    swatches: AT_PLAY_LIPSTICK_SWATCHES,
  },
  {
    id: "creamy-lipstick",
    title: "Batom Cremoso",
    subtitle: "Beijo Cremoso · Carinho Especial",
    swatches: CREAMY_LIPSTICK_SWATCHES,
  },
  {
    id: "matte-nude-lipstick",
    title: "Batom Matte Nude",
    subtitle: "Boca Matte · Boca de Diva",
    swatches: MATTE_NUDE_LIPSTICK_SWATCHES,
  },
  {
    id: "nude-lip-liner",
    title: "Lápis Labial Nude",
    subtitle: "Boca de Diva",
    swatches: NUDE_LIP_LINER_SWATCHES,
  },
  {
    id: "lip-gloss",
    title: "Brilho Labial Unlimited",
    subtitle: "Lábios de Luxo",
    swatches: LIP_GLOSS_SWATCHES,
  },
  {
    id: "eye-pencil",
    title: "Lápis para os Olhos At Play",
    subtitle: "Olhar Delineado · Mini + Olhar · Olhar Poderoso",
    swatches: EYE_PENCIL_SWATCHES,
  },
  {
    id: "brow-pencil",
    title: "Lápis Duo de Sobrancelha At Play",
    subtitle: "Olhar Delineado · Olhar Poderoso",
    swatches: BROW_PENCIL_SWATCHES,
  },
];

const FROM_PRICE_CENTS = 3990;

export const GIFT_CATALOG_CONTENT = {
  brand: { eyebrow: "NATAL ROSA", name: "Experiência Laís" },
  hero: {
    eyebrow: "NATAL ROSA",
    titleLines: ["Presentear", "é cuidar"],
    description:
      "Presentes Mary Kay escolhidos com carinho. Monte seu pedido aqui e envie direto para mim no WhatsApp.",
    coverAlt: "Presentes Mary Kay com sacola de presente",
    badge: {
      prefix: "a partir de",
      fromPriceCents: FROM_PRICE_CENTS,
      suffix: "embalagem inclusa",
    },
    ctaLabel: "Ver os presentes",
  },
  about: {
    imageAlt: "Laís Barbosa",
    title: "Olá, eu sou a Laís!",
    role: "Consultora de Beleza Independente Mary Kay",
    text: "Acredito que presentear é uma forma de cuidar de quem a gente ama. Por isso escolhi com carinho cada kit deste catálogo, para você encontrar o presente ideal para cada pessoa e cada orçamento.",
    pills: [
      "Atendimento personalizado",
      "Embalagem inclusa",
      "Presentes para todos os bolsos",
    ],
  },
  catalogSection: {
    title: "Qual presente combina?",
    subtitle: "Encontre o mimo perfeito para cada orçamento",
    emptyMessage: "Nenhum presente nessa combinação. Tente outro filtro.",
    noDiscountLabel: "Preço de Natal",
  },
  colorGuide: {
    title: "Guia de cores",
    subtitle: "Escolha a cor ao fazer a sua encomenda",
  },
  howToOrder: {
    title: "Como encomendar",
    subtitle: "É simples, rápido e com embalagem inclusa",
    steps: [
      {
        title: "Escolha seu presente",
        text: "Adicione os kits ao pedido e escolha as cores ou fragrâncias.",
      },
      {
        title: "Fale comigo",
        text: "Envie o pedido pelo WhatsApp e confirme disponibilidade e prazo.",
      },
      {
        title: "Receba com carinho",
        text: "Seu presente chega embalado, pronto para encantar.",
      },
    ],
    contact: {
      title: "Faça sua encomenda",
      whatsappLabel: "WhatsApp:",
      instagramLabel: "Instagram:",
      instagramHandle: "@lais.carreiro",
      instagramUrl: "https://instagram.com/lais.carreiro",
      ctaLabel: "Chamar no WhatsApp",
      whatsappMessage:
        "Olá, Laís! Vi o catálogo Natal Rosa e gostaria de ajuda para escolher um presente.",
    },
  },
  footer: {
    lines: [
      "Dezembro 2026 · Produtos Mary Kay · Valores válidos até 31/12/2026, enquanto durarem os estoques. Consulte disponibilidade e prazo · Fragrâncias sob encomenda.",
      "Presentear é cuidar. Com carinho, Laís Barbosa · Experiência Laís",
    ],
  },
} as const;

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  AT_PLAY_LIPSTICK_SWATCHES,
  BROW_PENCIL_SWATCHES,
  BUDGET_FILTERS,
  CATEGORY_FILTERS,
  COLOR_GUIDE_SECTIONS,
  CONSULTANT_IMAGE,
  COVER_IMAGE,
  CREAMY_LIPSTICK_SWATCHES,
  EYE_PENCIL_SWATCHES,
  FRAGRANCES,
  GIFT_CATALOG_CONTENT,
  GIFT_KITS,
  LIP_GLOSS_SWATCHES,
  MATTE_NUDE_LIPSTICK_SWATCHES,
  NUDE_LIP_LINER_SWATCHES,
  SKIN_TYPES,
  type Swatch,
} from "./gift-catalog";

const NEW_KIT_IDS = [
  "minienc",
  "minimag",
  "corpo",
  "maos",
  "beijo",
  "matte",
  "delin",
  "miniolhar",
] as const;

const NEW_KIT_PRICES: readonly (readonly [string, number])[] = [
  ["minienc", 4290],
  ["minimag", 4290],
  ["corpo", 4490],
  ["maos", 4890],
  ["beijo", 5790],
  ["matte", 6190],
  ["delin", 7180],
  ["miniolhar", 7880],
];

const EXPECTED_PRICES: readonly (readonly [string, number, number])[] = [
  ["mimo", 3990, 4990],
  ["dupla", 7990, 8980],
  ["carinho", 8990, 10680],
  ["boca", 8990, 10080],
  ["toque", 9290, 10380],
  ["banho", 9690, 10780],
  ["encanto", 9990, 10780],
  ["embrace", 10990, 12990],
  ["pele", 10990, 12980],
  ["hidrat", 12990, 14480],
  ["ele", 13190, 14690],
  ["olhar", 13990, 16170],
  ["labios", 13990, 16070],
  ["ritual", 13990, 15880],
  ["autocuid", 13990, 14970],
  ["tw", 15990, 18980],
  ["ela", 17090, 18990],
  ["tp", 17290, 19280],
  ["hb", 17490, 19580],
  ["joy", 18490, 20680],
  ["upscale", 18990, 21580],
  ["mkmen", 20590, 22970],
  ["prem", 29990, 32690],
];

function publicFileExists(src: string): boolean {
  return existsSync(
    fileURLToPath(new URL(`../../public${src}`, import.meta.url)),
  );
}

function kitById(id: string) {
  const kit = GIFT_KITS.find((candidate) => candidate.id === id);
  if (!kit) {
    throw new Error(`kit ${id} ausente`);
  }
  return kit;
}

const allSwatches: readonly Swatch[] = COLOR_GUIDE_SECTIONS.flatMap(
  (section) => section.swatches,
);

describe("gift-catalog: kits", () => {
  it("tem 31 kits com ids únicos: 8 novos primeiro, depois os 23 antigos", () => {
    expect(GIFT_KITS).toHaveLength(31);
    expect(new Set(GIFT_KITS.map((kit) => kit.id)).size).toBe(31);
    expect(GIFT_KITS.map((kit) => kit.id)).toEqual([
      ...NEW_KIT_IDS,
      ...EXPECTED_PRICES.map(([id]) => id),
    ]);
  });

  it("os 23 kits antigos mantêm preços 'por' e 'de'", () => {
    for (const [id, price, original] of EXPECTED_PRICES) {
      const kit = kitById(id);
      expect(kit.priceCents).toBe(price);
      expect(kit.originalPriceCents).toBe(original);
    }
  });

  it("preços dos kits novos batem com a referência e não têm preço 'de'", () => {
    for (const [id, price] of NEW_KIT_PRICES) {
      const kit = kitById(id);
      expect(kit.priceCents).toBe(price);
      expect(kit.originalPriceCents).toBeUndefined();
      expect(kit.note).toBeUndefined();
    }
  });

  it("todo preço é inteiro > 0 e, quando existe, o 'de' é inteiro e maior que o 'por'", () => {
    for (const kit of GIFT_KITS) {
      expect(Number.isInteger(kit.priceCents)).toBe(true);
      expect(kit.priceCents).toBeGreaterThan(0);
      if (kit.originalPriceCents === undefined) {
        continue;
      }
      expect(Number.isInteger(kit.originalPriceCents)).toBe(true);
      expect(kit.originalPriceCents).toBeGreaterThan(kit.priceCents);
    }
  });

  it("kits novos: nome, itens, categorias e etiqueta batem com a referência", () => {
    const expected = [
      [
        "minienc",
        "Mini Encanto",
        ["Modern Charm Deo Colônia 10 ml", "Embalagem de presente"],
        ["fragrance", "for-her"],
        "EDIÇÃO LIMITADA",
      ],
      [
        "minimag",
        "Mini Magnético",
        ["Magnetic Passion Edge Deo Parfum 10 ml", "Embalagem de presente"],
        ["fragrance", "for-him"],
        "EDIÇÃO LIMITADA",
      ],
      [
        "corpo",
        "Corpo Perfumado",
        ["Hidratante Desodorante Corporal 200 g", "Embalagem de presente"],
        ["skincare"],
        undefined,
      ],
      [
        "maos",
        "Mãos de Seda",
        ["Deo Hidratante para as Mãos 85 g", "Embalagem de presente"],
        ["skincare"],
        undefined,
      ],
      [
        "beijo",
        "Beijo Cremoso",
        ["Batom Cremoso", "Embalagem de presente"],
        ["makeup"],
        undefined,
      ],
      [
        "matte",
        "Boca Matte",
        ["Batom Matte", "Embalagem de presente"],
        ["makeup"],
        undefined,
      ],
      [
        "delin",
        "Olhar Delineado",
        ["Lápis para os Olhos At Play", "Lápis Duo de Sobrancelha At Play"],
        ["makeup"],
        undefined,
      ],
      [
        "miniolhar",
        "Mini + Olhar",
        ["Modern Charm Deo Colônia 10 ml", "Lápis para os Olhos At Play"],
        ["fragrance", "makeup", "for-her"],
        "EDIÇÃO LIMITADA",
      ],
    ] as const;
    for (const [id, name, items, categories, tag] of expected) {
      const kit = kitById(id);
      expect(kit.name).toBe(name);
      expect(kit.items).toEqual(items);
      expect(kit.categories).toEqual(categories);
      expect(kit.tag).toBe(tag);
    }
  });

  it("kits novos: opções select e de cor usam as paletas existentes", () => {
    expect(kitById("minienc").select).toBeUndefined();
    expect(kitById("minienc").picks).toBeUndefined();
    expect(kitById("minimag").select).toBeUndefined();
    expect(kitById("minimag").picks).toBeUndefined();
    expect(kitById("corpo").select).toEqual({
      label: "Fragrância",
      options: [...FRAGRANCES],
    });
    expect(kitById("maos").select).toEqual({
      label: "Versão",
      options: ["Satin Hands Citrus", "Satin Hands sem fragrância"],
    });
    expect(kitById("beijo").picks).toEqual([
      { label: "Cor do batom", swatches: CREAMY_LIPSTICK_SWATCHES },
    ]);
    expect(kitById("beijo").picks?.[0]?.swatches).toBe(
      CREAMY_LIPSTICK_SWATCHES,
    );
    expect(kitById("matte").picks?.map((pick) => pick.label)).toEqual([
      "Cor do batom",
    ]);
    expect(kitById("matte").picks?.[0]?.swatches).toBe(
      MATTE_NUDE_LIPSTICK_SWATCHES,
    );
    expect(kitById("delin").picks?.map((pick) => pick.label)).toEqual([
      "Lápis de olhos",
      "Lápis duo de sobrancelha",
    ]);
    expect(kitById("delin").picks?.[0]?.swatches).toBe(EYE_PENCIL_SWATCHES);
    expect(kitById("delin").picks?.[1]?.swatches).toBe(BROW_PENCIL_SWATCHES);
    expect(kitById("miniolhar").picks?.map((pick) => pick.label)).toEqual([
      "Lápis de olhos",
    ]);
    expect(kitById("miniolhar").picks?.[0]?.swatches).toBe(EYE_PENCIL_SWATCHES);
    expect(kitById("miniolhar").select).toBeUndefined();
  });

  it("fotos dos kits novos são 900×552 em /catalog/img", () => {
    for (const id of NEW_KIT_IDS) {
      expect(kitById(id).image).toEqual({
        src: `/catalog/img/${id}.jpg`,
        width: 900,
        height: 552,
      });
    }
  });

  it("todo kit tem itens e ao menos uma categoria válida", () => {
    const validCategories = CATEGORY_FILTERS.map((filter) => filter.id);
    for (const kit of GIFT_KITS) {
      expect(kit.items.length).toBeGreaterThan(0);
      expect(kit.categories.length).toBeGreaterThan(0);
      for (const category of kit.categories) {
        expect(validCategories).toContain(category);
      }
    }
  });

  it("toda imagem referenciada existe em public/ com dimensões positivas", () => {
    const images = [
      COVER_IMAGE,
      CONSULTANT_IMAGE,
      ...GIFT_KITS.map((kit) => kit.image),
    ];
    for (const image of images) {
      expect(publicFileExists(image.src), image.src).toBe(true);
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
    }
  });

  it("toda amostra com imagem existe em public/ e toda cor RGB está em 0–255", () => {
    for (const swatch of allSwatches) {
      if (swatch.fill.kind === "image") {
        expect(publicFileExists(swatch.fill.src), swatch.fill.src).toBe(true);
        continue;
      }
      for (const channel of swatch.fill.rgb) {
        expect(Number.isInteger(channel)).toBe(true);
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(255);
      }
    }
  });

  it("etiquetas e notas batem com a referência", () => {
    expect(kitById("mimo").tag).toBe("MAIS ACESSÍVEL");
    expect(kitById("toque").tag).toBe("AMIGO SECRETO");
    expect(kitById("autocuid").tag).toBe("KIT COMPLETO");
    expect(kitById("prem").tag).toBe("PRESENTE PREMIUM");
    expect(kitById("dupla").tag).toBeUndefined();
    expect(kitById("banho").note).toBe("Sob encomenda");
    expect(kitById("encanto").note).toBe("Sob encomenda");
    expect(kitById("autocuid").note).toBe("Sob encomenda");
    expect(kitById("tw").note).toBe("Sem sacola");
    expect(kitById("prem").note).toBeUndefined();
  });

  it("opções select e de cor batem com a referência", () => {
    expect(kitById("banho").select).toEqual({
      label: "Fragrância",
      options: ["Amora & Baunilha", "Maçã & Amêndoa"],
    });
    expect(kitById("encanto").select?.options).toEqual([...FRAGRANCES]);
    expect(kitById("autocuid").select?.options).toEqual([...FRAGRANCES]);
    expect(kitById("tw").select).toEqual({
      label: "Tipo de pele",
      options: [...SKIN_TYPES],
    });
    expect(kitById("prem").select?.label).toBe("Tipo de pele");
    expect(kitById("boca").picks?.map((pick) => pick.label)).toEqual([
      "Cor do batom nude",
      "Lápis labial",
    ]);
    expect(kitById("olhar").picks?.map((pick) => pick.label)).toEqual([
      "Lápis de olhos",
      "Lápis duo de sobrancelha",
    ]);
    expect(kitById("labios").picks?.map((pick) => pick.label)).toEqual([
      "Cor do brilho",
    ]);
    expect(kitById("mimo").picks?.[0]?.swatches).toBe(
      AT_PLAY_LIPSTICK_SWATCHES,
    );
    expect(kitById("toque").picks).toBeUndefined();
    expect(kitById("toque").select).toBeUndefined();
  });

  it("nomes de amostra são únicos dentro de cada paleta", () => {
    for (const section of COLOR_GUIDE_SECTIONS) {
      const names = section.swatches.map((swatch) => swatch.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe("gift-catalog: paletas e guia de cores", () => {
  it("cada lista de cores tem a contagem da referência", () => {
    expect(AT_PLAY_LIPSTICK_SWATCHES).toHaveLength(12);
    expect(CREAMY_LIPSTICK_SWATCHES).toHaveLength(13);
    expect(MATTE_NUDE_LIPSTICK_SWATCHES).toHaveLength(4);
    expect(NUDE_LIP_LINER_SWATCHES).toHaveLength(2);
    expect(LIP_GLOSS_SWATCHES).toHaveLength(7);
    expect(EYE_PENCIL_SWATCHES).toHaveLength(2);
    expect(BROW_PENCIL_SWATCHES).toHaveLength(2);
  });

  it("brilho tem acabamento (ou não) conforme a referência", () => {
    expect(
      LIP_GLOSS_SWATCHES.map((swatch) => [swatch.name, swatch.finish ?? ""]),
    ).toEqual([
      ["Tawny Nude", "Cremoso"],
      ["Fancy Coral", ""],
      ["Beach Bronze", "Cintilante"],
      ["Pink Ballerina", "Perolado"],
      ["Nude Blush", "Cremoso"],
      ["Unique Mauve", "Cremoso"],
      ["Sheer Illusion", "Cintilante"],
    ]);
    expect(LIP_GLOSS_SWATCHES[0]?.fill).toEqual({
      kind: "color",
      rgb: [130, 79, 64],
    });
  });

  it("matte nude pula mat1 e lápis labial usa cor RGB", () => {
    expect(MATTE_NUDE_LIPSTICK_SWATCHES.map((swatch) => swatch.fill)).toEqual([
      { kind: "image", src: "/catalog/sw/mat0.jpg" },
      { kind: "image", src: "/catalog/sw/mat2.jpg" },
      { kind: "image", src: "/catalog/sw/mat3.jpg" },
      { kind: "image", src: "/catalog/sw/mat4.jpg" },
    ]);
    expect(NUDE_LIP_LINER_SWATCHES[1]).toEqual({
      name: "Beige Nude",
      fill: { kind: "color", rgb: [190, 132, 116] },
    });
  });

  it("o guia tem as 7 seções com título e subtítulo da spec", () => {
    expect(
      COLOR_GUIDE_SECTIONS.map((section) => [section.title, section.subtitle]),
    ).toEqual([
      ["Batom Líquido Matte At Play", "Mimo de Natal · Dupla Encantadora"],
      ["Batom Cremoso", "Beijo Cremoso · Carinho Especial"],
      ["Batom Matte Nude", "Boca Matte · Boca de Diva"],
      ["Lápis Labial Nude", "Boca de Diva"],
      ["Brilho Labial Unlimited", "Lábios de Luxo"],
      [
        "Lápis para os Olhos At Play",
        "Olhar Delineado · Mini + Olhar · Olhar Poderoso",
      ],
      ["Lápis Duo de Sobrancelha At Play", "Olhar Delineado · Olhar Poderoso"],
    ]);
  });

  it("subtítulo de cada seção lista os kits que usam a paleta, na ordem do catálogo", () => {
    for (const section of COLOR_GUIDE_SECTIONS) {
      const names = GIFT_KITS.filter((kit) =>
        (kit.picks ?? []).some((pick) => pick.swatches === section.swatches),
      ).map((kit) => kit.name);
      expect(section.subtitle, section.title).toBe(names.join(" · "));
    }
  });

  it("amostras do guia usam a mesma paleta dos kits", () => {
    const palettes = new Set(
      GIFT_KITS.flatMap((kit) => kit.picks ?? []).map((pick) => pick.swatches),
    );
    for (const section of COLOR_GUIDE_SECTIONS) {
      expect(palettes.has(section.swatches)).toBe(true);
    }
  });
});

describe("gift-catalog: filtros e textos", () => {
  it("filtros de orçamento e categoria batem com a referência", () => {
    expect(BUDGET_FILTERS.map((filter) => filter.label)).toEqual([
      "Todos",
      "Até R$ 80",
      "R$ 80 a R$ 100",
      "R$ 100 a R$ 150",
      "Acima de R$ 150",
    ]);
    expect(CATEGORY_FILTERS.map((filter) => filter.label)).toEqual([
      "Tudo",
      "Maquiagem",
      "Perfumaria",
      "Autocuidado",
      "Para ele",
      "Para ela",
    ]);
  });

  it("o preço 'a partir de' do hero é o menor preço do catálogo", () => {
    const cheapest = Math.min(...GIFT_KITS.map((kit) => kit.priceCents));
    expect(GIFT_CATALOG_CONTENT.hero.badge.fromPriceCents).toBe(cheapest);
  });

  it("textos principais batem com a referência", () => {
    const content = GIFT_CATALOG_CONTENT;
    expect(content.hero.titleLines).toEqual(["Presentear", "é cuidar"]);
    expect(content.hero.eyebrow).toBe("NATAL ROSA");
    expect(content.about.title).toBe("Olá, eu sou a Laís!");
    expect(content.about.pills).toHaveLength(3);
    expect(content.catalogSection.title).toBe("Qual presente combina?");
    expect(content.catalogSection.noDiscountLabel).toBe("Preço de Natal");
    expect(content.catalogSection.emptyMessage).toBe(
      "Nenhum presente nessa combinação. Tente outro filtro.",
    );
    expect(content.colorGuide.title).toBe("Guia de cores");
    expect(content.howToOrder.steps.map((step) => step.title)).toEqual([
      "Escolha seu presente",
      "Fale comigo",
      "Receba com carinho",
    ]);
    expect(content.howToOrder.contact.instagramUrl).toBe(
      "https://instagram.com/lais.carreiro",
    );
    expect(content.howToOrder.contact.whatsappMessage).toBe(
      "Olá, Laís! Vi o catálogo Natal Rosa e gostaria de ajuda para escolher um presente.",
    );
    expect(content.footer.lines).toHaveLength(2);
    expect(content.footer.lines[1]).toBe(
      "Presentear é cuidar. Com carinho, Laís Barbosa · Experiência Laís",
    );
  });
});

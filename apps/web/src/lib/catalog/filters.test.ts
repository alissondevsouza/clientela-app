import { describe, expect, it } from "vitest";
import {
  GIFT_KITS,
  type GiftCategoryId,
  type GiftKit,
} from "../../content/gift-catalog";
import { filterKits } from "./filters";

function kit(
  id: string,
  priceCents: number,
  categories: readonly GiftCategoryId[] = ["makeup"],
): GiftKit {
  return {
    id,
    name: id,
    image: { src: `/catalog/img/${id}.jpg`, width: 1, height: 1 },
    priceCents,
    originalPriceCents: priceCents + 1,
    items: ["item"],
    categories,
  };
}

const ids = (kits: readonly GiftKit[]) => kits.map((k) => k.id);

describe("filterKits: orçamento", () => {
  const kits = [
    kit("a-7999", 7999),
    kit("b-8000", 8000),
    kit("c-8001", 8001),
    kit("d-10000", 10000),
    kit("e-10001", 10001),
    kit("f-15000", 15000),
    kit("g-15001", 15001),
  ];

  it("'Todos' não filtra", () => {
    expect(ids(filterKits(kits, { budget: "all", category: "all" }))).toEqual(
      ids(kits),
    );
  });

  it("'Até R$ 80' inclui exatamente 8000", () => {
    expect(
      ids(filterKits(kits, { budget: "up-to-80", category: "all" })),
    ).toEqual(["a-7999", "b-8000"]);
  });

  it("'R$ 80 a R$ 100' exclui 8000 e inclui 8001 e 10000", () => {
    expect(
      ids(filterKits(kits, { budget: "80-to-100", category: "all" })),
    ).toEqual(["c-8001", "d-10000"]);
  });

  it("'R$ 100 a R$ 150' exclui 10000 e inclui 10001 e 15000", () => {
    expect(
      ids(filterKits(kits, { budget: "100-to-150", category: "all" })),
    ).toEqual(["e-10001", "f-15000"]);
  });

  it("'Acima de R$ 150' exclui 15000", () => {
    expect(
      ids(filterKits(kits, { budget: "above-150", category: "all" })),
    ).toEqual(["g-15001"]);
  });
});

describe("filterKits: categoria e combinação", () => {
  const kits = [
    kit("maq-barato", 5000, ["makeup"]),
    kit("maq-caro", 20000, ["makeup", "skincare"]),
    kit("perf-ele", 12000, ["fragrance", "for-him"]),
    kit("perf-ela", 18000, ["fragrance", "for-her"]),
  ];

  it("cada categoria devolve só os kits que a contêm", () => {
    expect(
      ids(filterKits(kits, { budget: "all", category: "makeup" })),
    ).toEqual(["maq-barato", "maq-caro"]);
    expect(
      ids(filterKits(kits, { budget: "all", category: "skincare" })),
    ).toEqual(["maq-caro"]);
    expect(
      ids(filterKits(kits, { budget: "all", category: "fragrance" })),
    ).toEqual(["perf-ele", "perf-ela"]);
    expect(
      ids(filterKits(kits, { budget: "all", category: "for-him" })),
    ).toEqual(["perf-ele"]);
    expect(
      ids(filterKits(kits, { budget: "all", category: "for-her" })),
    ).toEqual(["perf-ela"]);
  });

  it("combina orçamento e categoria com E", () => {
    expect(
      ids(filterKits(kits, { budget: "above-150", category: "fragrance" })),
    ).toEqual(["perf-ela"]);
  });

  it("combinação sem resultado devolve lista vazia", () => {
    expect(
      filterKits(kits, { budget: "up-to-80", category: "for-her" }),
    ).toEqual([]);
  });

  it("não altera a lista de entrada e preserva a ordem", () => {
    const copy = [...kits];
    filterKits(kits, { budget: "all", category: "makeup" });
    expect(kits).toEqual(copy);
  });
});

describe("filterKits: catálogo real", () => {
  it("sem filtros devolve os 31 kits", () => {
    expect(
      filterKits(GIFT_KITS, { budget: "all", category: "all" }),
    ).toHaveLength(31);
  });

  it("'Até R$ 80' devolve os 8 kits novos e os dois mais baratos antigos", () => {
    expect(
      ids(filterKits(GIFT_KITS, { budget: "up-to-80", category: "all" })),
    ).toEqual([
      "minienc",
      "minimag",
      "corpo",
      "maos",
      "beijo",
      "matte",
      "delin",
      "miniolhar",
      "mimo",
      "dupla",
    ]);
  });

  it("'Acima de R$ 150' + 'Para ele' devolve os kits masculinos caros", () => {
    expect(
      ids(filterKits(GIFT_KITS, { budget: "above-150", category: "for-him" })),
    ).toEqual(["upscale", "mkmen"]);
  });

  it("'R$ 80 a R$ 100' + 'Perfumaria' é vazio", () => {
    expect(
      filterKits(GIFT_KITS, { budget: "80-to-100", category: "fragrance" }),
    ).toEqual([]);
  });
});

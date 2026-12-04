import { describe, expect, it } from "vitest";
import { GIFT_KITS, type GiftKit } from "../../content/gift-catalog";
import { lineOptionTexts } from "./option-texts";

function kitById(id: string): GiftKit {
  const kit = GIFT_KITS.find((candidate) => candidate.id === id);
  if (!kit) {
    throw new Error(`kit ${id} ausente`);
  }
  return kit;
}

describe("lineOptionTexts", () => {
  it("kit sem opções devolve lista vazia", () => {
    expect(
      lineOptionTexts(kitById("toque"), {
        kitId: "toque",
        selections: {},
        quantity: 1,
      }),
    ).toEqual([]);
  });

  it("select vira 'rótulo: valor'", () => {
    expect(
      lineOptionTexts(kitById("encanto"), {
        kitId: "encanto",
        selections: { Fragrância: "Lavanda & Coco" },
        quantity: 1,
      }),
    ).toEqual(["Fragrância: Lavanda & Coco"]);
  });

  it("cores seguem a ordem do kit, não a da seleção", () => {
    expect(
      lineOptionTexts(kitById("boca"), {
        kitId: "boca",
        selections: {
          "Lápis labial": "Beige Nude",
          "Cor do batom nude": "Belissimo Nude",
        },
        quantity: 1,
      }),
    ).toEqual([
      "Cor do batom nude: Belissimo Nude",
      "Lápis labial: Beige Nude",
    ]);
  });

  it("brilho com acabamento mostra '(acabamento)'; sem acabamento não", () => {
    const kit = kitById("labios");
    expect(
      lineOptionTexts(kit, {
        kitId: "labios",
        selections: { "Cor do brilho": "Tawny Nude" },
        quantity: 1,
      }),
    ).toEqual(["Cor do brilho: Tawny Nude (Cremoso)"]);
    expect(
      lineOptionTexts(kit, {
        kitId: "labios",
        selections: { "Cor do brilho": "Fancy Coral" },
        quantity: 1,
      }),
    ).toEqual(["Cor do brilho: Fancy Coral"]);
  });
});

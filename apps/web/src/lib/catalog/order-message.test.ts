import { describe, expect, it } from "vitest";
import { GIFT_KITS } from "../../content/gift-catalog";
import type { Cart } from "./cart";
import { buildOrderMessage } from "./order-message";

// R$ + NBSP (U+00A0), como o Intl pt-BR gera em formatBRL.
const R = "R$ ";
const HEADER = "*Novo pedido — Catálogo Natal Rosa*";
const INTRO = "Olá, Laís! Quero fazer uma encomenda:";
const FOOTER = "Pode confirmar disponibilidade e prazo?";

function message(cart: Cart): string {
  return buildOrderMessage(cart, GIFT_KITS);
}

describe("buildOrderMessage", () => {
  it("1 item sem opção, quantidade 1", () => {
    const expected = [
      HEADER,
      "",
      INTRO,
      "",
      `*1.* 1x Toque de Seda — ${R}92,90`,
      "",
      "*Itens:* 1",
      `*Total:* ${R}92,90`,
      "",
      FOOTER,
    ].join("\n");

    expect(message([{ kitId: "toque", selections: {}, quantity: 1 }])).toBe(
      expected,
    );
  });

  it("quantidade > 1 mostra a linha 'cada'", () => {
    const expected = [
      HEADER,
      "",
      INTRO,
      "",
      `*1.* 2x Mimo de Natal — ${R}79,80`,
      "   • Cor do batom: Red Alert",
      `   • ${R}39,90 cada`,
      "",
      "*Itens:* 2",
      `*Total:* ${R}79,80`,
      "",
      FOOTER,
    ].join("\n");

    expect(
      message([
        {
          kitId: "mimo",
          selections: { "Cor do batom": "Red Alert" },
          quantity: 2,
        },
      ]),
    ).toBe(expected);
  });

  it("item com select", () => {
    const expected = [
      HEADER,
      "",
      INTRO,
      "",
      `*1.* 1x Encanto Perfumado — ${R}99,90`,
      "   • Fragrância: Lavanda & Coco",
      "",
      "*Itens:* 1",
      `*Total:* ${R}99,90`,
      "",
      FOOTER,
    ].join("\n");

    expect(
      message([
        {
          kitId: "encanto",
          selections: { Fragrância: "Lavanda & Coco" },
          quantity: 1,
        },
      ]),
    ).toBe(expected);
  });

  it("item com duas cores, na ordem do kit", () => {
    const expected = [
      HEADER,
      "",
      INTRO,
      "",
      `*1.* 1x Boca de Diva — ${R}89,90`,
      "   • Cor do batom nude: Belissimo Nude",
      "   • Lápis labial: Beige Nude",
      "",
      "*Itens:* 1",
      `*Total:* ${R}89,90`,
      "",
      FOOTER,
    ].join("\n");

    expect(
      message([
        {
          kitId: "boca",
          selections: {
            "Lápis labial": "Beige Nude",
            "Cor do batom nude": "Belissimo Nude",
          },
          quantity: 1,
        },
      ]),
    ).toBe(expected);
  });

  it("brilho mostra o acabamento entre parênteses; sem acabamento não mostra", () => {
    const expectedWithFinish = [
      HEADER,
      "",
      INTRO,
      "",
      `*1.* 1x Lábios de Luxo — ${R}139,90`,
      "   • Cor do brilho: Tawny Nude (Cremoso)",
      "",
      "*Itens:* 1",
      `*Total:* ${R}139,90`,
      "",
      FOOTER,
    ].join("\n");
    expect(
      message([
        {
          kitId: "labios",
          selections: { "Cor do brilho": "Tawny Nude" },
          quantity: 1,
        },
      ]),
    ).toBe(expectedWithFinish);

    const expectedWithoutFinish = expectedWithFinish.replace(
      "Tawny Nude (Cremoso)",
      "Fancy Coral",
    );
    expect(
      message([
        {
          kitId: "labios",
          selections: { "Cor do brilho": "Fancy Coral" },
          quantity: 1,
        },
      ]),
    ).toBe(expectedWithoutFinish);
  });

  it("mensagem completa do exemplo do spec, caractere a caractere", () => {
    const expected =
      "*Novo pedido — Catálogo Natal Rosa*\n" +
      "\n" +
      "Olá, Laís! Quero fazer uma encomenda:\n" +
      "\n" +
      "*1.* 2x Mimo de Natal — R$ 79,80\n" +
      "   • Cor do batom: Red Alert\n" +
      "   • R$ 39,90 cada\n" +
      "*2.* 1x Encanto Perfumado — R$ 99,90\n" +
      "   • Fragrância: Lavanda & Coco\n" +
      "\n" +
      "*Itens:* 3\n" +
      "*Total:* R$ 179,70\n" +
      "\n" +
      "Pode confirmar disponibilidade e prazo?";

    const text = message([
      {
        kitId: "mimo",
        selections: { "Cor do batom": "Red Alert" },
        quantity: 2,
      },
      {
        kitId: "encanto",
        selections: { Fragrância: "Lavanda & Coco" },
        quantity: 1,
      },
    ]);

    expect(text).toBe(expected);
    expect(text.endsWith("\n")).toBe(false);
    expect(text).toContain(" ");
  });

  it("soma itens e total de várias linhas", () => {
    const text = message([
      { kitId: "toque", selections: {}, quantity: 3 },
      { kitId: "ritual", selections: {}, quantity: 1 },
    ]);

    expect(text).toContain("*Itens:* 4");
    expect(text).toContain(`*Total:* ${R}418,60`);
    expect(text).toContain(`*2.* 1x Ritual de Limpeza — ${R}139,90`);
  });

  it("pedido vazio devolve texto vazio", () => {
    expect(message([])).toBe("");
  });
});

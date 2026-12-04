import { describe, expect, it } from "vitest";
import { GIFT_KITS, type GiftKit } from "../../content/gift-catalog";
import {
  addKit,
  buildLineKey,
  type Cart,
  cartTotals,
  decrementLine,
  incrementLine,
  lineKeyOf,
  MAX_LINE_QUANTITY,
} from "./cart";

function kitById(id: string): GiftKit {
  const kit = GIFT_KITS.find((candidate) => candidate.id === id);
  if (!kit) {
    throw new Error(`kit ${id} ausente`);
  }
  return kit;
}

const mimo = kitById("mimo");
const boca = kitById("boca");
const encanto = kitById("encanto");
const toque = kitById("toque");
const minienc = kitById("minienc");
const RED = { "Cor do batom": "Red Alert" };
const PEACH = { "Cor do batom": "Peach Party" };

function mustAdd(cart: Cart, kit: GiftKit, selections: Record<string, string>) {
  const result = addKit(cart, kit, selections);
  if (result.status !== "added") {
    throw new Error(`esperava added, veio ${result.status}`);
  }
  return result.cart;
}

describe("addKit", () => {
  it("sem cor obrigatória não adiciona e devolve a primeira opção faltante", () => {
    const cart: Cart = [{ kitId: "mimo", selections: RED, quantity: 1 }];
    expect(addKit(cart, mimo, {})).toEqual({
      status: "missing",
      optionLabel: "Cor do batom",
    });
    expect(cart).toEqual([{ kitId: "mimo", selections: RED, quantity: 1 }]);
  });

  it("com duas opções, devolve a primeira que falta", () => {
    expect(addKit([], boca, {})).toEqual({
      status: "missing",
      optionLabel: "Cor do batom nude",
    });
    expect(addKit([], boca, { "Cor do batom nude": "Belissimo Nude" })).toEqual(
      { status: "missing", optionLabel: "Lápis labial" },
    );
  });

  it("cor fora da paleta da opção conta como faltante", () => {
    expect(addKit([], mimo, { "Cor do batom": "Tawny Nude" })).toEqual({
      status: "missing",
      optionLabel: "Cor do batom",
    });
  });

  it("kit com select sem valor devolve o select como faltante", () => {
    expect(addKit([], encanto, {})).toEqual({
      status: "missing",
      optionLabel: "Fragrância",
    });
    expect(addKit([], encanto, { Fragrância: "Baunilha" })).toEqual({
      status: "missing",
      optionLabel: "Fragrância",
    });
  });

  it("kit novo sem opções (sem preço 'de') adiciona com seleção vazia", () => {
    expect(mustAdd([], minienc, {})).toEqual([
      { kitId: "minienc", selections: {}, quantity: 1 },
    ]);
  });

  it("kit novo com cor exige a escolha antes de adicionar", () => {
    expect(addKit([], kitById("matte"), {})).toEqual({
      status: "missing",
      optionLabel: "Cor do batom",
    });
    expect(
      addKit([], kitById("maos"), { Versão: "Satin Hands sem fragrância" }),
    ).toMatchObject({ status: "added" });
  });

  it("kit sem opções adiciona com seleção vazia", () => {
    const cart = mustAdd([], toque, {});
    expect(cart).toEqual([{ kitId: "toque", selections: {}, quantity: 1 }]);
  });

  it("adiciona 1 unidade e não altera o carrinho original", () => {
    const original: Cart = [];
    const cart = mustAdd(original, mimo, RED);
    expect(cart).toEqual([{ kitId: "mimo", selections: RED, quantity: 1 }]);
    expect(original).toEqual([]);
  });

  it("mesma combinação soma quantidade na mesma linha", () => {
    const cart = mustAdd(mustAdd([], mimo, RED), mimo, RED);
    expect(cart).toHaveLength(1);
    expect(cart[0]?.quantity).toBe(2);
  });

  it("combinação diferente cria linha nova", () => {
    const cart = mustAdd(mustAdd([], mimo, RED), mimo, PEACH);
    expect(cart).toHaveLength(2);
    expect(cart.map((line) => line.quantity)).toEqual([1, 1]);
  });

  it("ignora chaves de seleção que o kit não tem", () => {
    const cart = mustAdd([], mimo, { ...RED, Fragrância: "Lavanda & Coco" });
    expect(cart[0]?.selections).toEqual(RED);
  });

  it("linha em 99: adicionar de novo sinaliza limite e não altera o pedido", () => {
    const full: Cart = [
      { kitId: "mimo", selections: RED, quantity: MAX_LINE_QUANTITY },
    ];
    const result = addKit(full, mimo, RED);
    expect(result).toEqual({ status: "limit" });
    expect(full[0]?.quantity).toBe(99);
  });

  it("linha em 98 ainda aceita mais um", () => {
    const cart = mustAdd(
      [{ kitId: "mimo", selections: RED, quantity: 98 }],
      mimo,
      RED,
    );
    expect(cart[0]?.quantity).toBe(99);
  });
});

describe("buildLineKey", () => {
  it("é independente da ordem das chaves e distingue kit e valores", () => {
    const a = buildLineKey("boca", { A: "1", B: "2" });
    const b = buildLineKey("boca", { B: "2", A: "1" });
    expect(a).toBe(b);
    expect(buildLineKey("dupla", { A: "1", B: "2" })).not.toBe(a);
    expect(buildLineKey("boca", { A: "1", B: "3" })).not.toBe(a);
  });

  it("não confunde valores que contêm separadores", () => {
    expect(buildLineKey("k", { a: "b|c" })).not.toBe(
      buildLineKey("k", { a: "b", c: "" }),
    );
  });
});

describe("incrementLine / decrementLine", () => {
  const cart: Cart = [
    { kitId: "mimo", selections: RED, quantity: 2 },
    { kitId: "mimo", selections: PEACH, quantity: 1 },
  ];
  const redKey = buildLineKey("mimo", RED);
  const peachKey = buildLineKey("mimo", PEACH);

  it("incrementa só a linha escolhida", () => {
    const next = incrementLine(cart, redKey);
    expect(next.map((line) => line.quantity)).toEqual([3, 1]);
  });

  it("incrementar em 99 mantém 99", () => {
    const full: Cart = [
      { kitId: "mimo", selections: RED, quantity: MAX_LINE_QUANTITY },
    ];
    expect(incrementLine(full, redKey)[0]?.quantity).toBe(99);
  });

  it("decrementa quando quantidade > 1", () => {
    expect(decrementLine(cart, redKey).map((line) => line.quantity)).toEqual([
      1, 1,
    ]);
  });

  it("decrementar de 1 remove a linha", () => {
    const next = decrementLine(cart, peachKey);
    expect(next).toHaveLength(1);
    expect(
      lineKeyOf(next[0] ?? { kitId: "", selections: {}, quantity: 0 }),
    ).toBe(redKey);
  });

  it("chave inexistente não altera nada", () => {
    expect(incrementLine(cart, "x")).toEqual(cart);
    expect(decrementLine(cart, "x")).toEqual(cart);
  });
});

describe("cartTotals", () => {
  it("3 × 3990 = 11970 sem erro de float", () => {
    const totals = cartTotals(
      [{ kitId: "mimo", selections: RED, quantity: 3 }],
      GIFT_KITS,
    );
    expect(totals.totalCents).toBe(11970);
    expect(totals.itemCount).toBe(3);
  });

  it("economia = Σ(de − por) × quantidade", () => {
    const totals = cartTotals(
      [
        { kitId: "mimo", selections: RED, quantity: 3 },
        {
          kitId: "carinho",
          selections: { "Cor do batom": "Red" },
          quantity: 2,
        },
      ],
      GIFT_KITS,
    );
    expect(totals.savingsCents).toBe((4990 - 3990) * 3 + (10680 - 8990) * 2);
    expect(totals.totalCents).toBe(3990 * 3 + 8990 * 2);
    expect(totals.itemCount).toBe(5);
  });

  it("kit sem preço 'de' soma no total e não conta na economia", () => {
    const totals = cartTotals(
      [
        { kitId: "minienc", selections: {}, quantity: 2 },
        { kitId: "mimo", selections: RED, quantity: 1 },
      ],
      GIFT_KITS,
    );
    expect(totals.totalCents).toBe(4290 * 2 + 3990);
    expect(totals.savingsCents).toBe(4990 - 3990);
    expect(totals.itemCount).toBe(3);
  });

  it("carrinho só com kits sem preço 'de' tem economia zero", () => {
    const totals = cartTotals(
      [{ kitId: "minienc", selections: {}, quantity: 3 }],
      GIFT_KITS,
    );
    expect(totals).toEqual({
      itemCount: 3,
      totalCents: 4290 * 3,
      savingsCents: 0,
    });
  });

  it("pedido vazio zera tudo e kit desconhecido é ignorado", () => {
    expect(cartTotals([], GIFT_KITS)).toEqual({
      itemCount: 0,
      totalCents: 0,
      savingsCents: 0,
    });
    expect(
      cartTotals(
        [{ kitId: "nao-existe", selections: {}, quantity: 4 }],
        GIFT_KITS,
      ),
    ).toEqual({ itemCount: 0, totalCents: 0, savingsCents: 0 });
  });

  it("totais são inteiros mesmo com 99 unidades de preço terminado em 90", () => {
    const totals = cartTotals(
      [{ kitId: "mimo", selections: RED, quantity: 99 }],
      GIFT_KITS,
    );
    expect(totals.totalCents).toBe(395010);
    expect(Number.isInteger(totals.totalCents)).toBe(true);
  });
});

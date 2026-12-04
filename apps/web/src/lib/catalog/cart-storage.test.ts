import { describe, expect, it } from "vitest";
import { GIFT_KITS } from "../../content/gift-catalog";
import type { Cart } from "./cart";
import {
  CART_STORAGE_KEY,
  parseStoredCart,
  readStoredCart,
  type StorageLike,
  serializeCart,
  writeStoredCart,
} from "./cart-storage";

const RED = { "Cor do batom": "Red Alert" };

function parse(value: unknown): Cart {
  return parseStoredCart(JSON.stringify(value), GIFT_KITS);
}

function memoryStorage(initial?: string): StorageLike & {
  data: Map<string, string>;
} {
  const data = new Map<string, string>();
  if (initial !== undefined) {
    data.set(CART_STORAGE_KEY, initial);
  }
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const throwingStorage: StorageLike = {
  getItem: () => {
    throw new Error("DOM storage indisponível");
  },
  setItem: () => {
    throw new Error("cota cheia");
  },
};

describe("parseStoredCart: entrada inválida", () => {
  it("nada salvo → []", () => {
    expect(parseStoredCart(null, GIFT_KITS)).toEqual([]);
  });

  it("JSON inválido → []", () => {
    expect(parseStoredCart("{quebrado", GIFT_KITS)).toEqual([]);
    expect(parseStoredCart("", GIFT_KITS)).toEqual([]);
  });

  it("JSON que não é lista → []", () => {
    expect(parse({ id: "mimo" })).toEqual([]);
    expect(parse("texto")).toEqual([]);
    expect(parse(null)).toEqual([]);
  });

  it("descarta item a item e mantém os válidos", () => {
    const cart = parse([
      { id: "kit-que-nao-existe", selections: {}, quantity: 1 },
      { id: "mimo", selections: RED, quantity: 0 },
      { id: "mimo", selections: RED, quantity: -2 },
      { id: "mimo", selections: RED, quantity: 1.5 },
      { id: "mimo", selections: RED, quantity: "2" },
      { id: "mimo", selections: RED },
      "lixo",
      null,
      { id: "toque", selections: {}, quantity: 2 },
    ]);

    expect(cart).toEqual([{ kitId: "toque", selections: {}, quantity: 2 }]);
  });

  it("formato antigo da referência (sem selections) é descartado", () => {
    expect(
      parse([
        { key: "mimo|Cor do batom: Red Alert", id: "mimo", opts: [], q: 1 },
      ]),
    ).toEqual([]);
  });
});

describe("parseStoredCart: revalidação contra o catálogo", () => {
  it("cor fora da paleta daquela opção → descarta", () => {
    expect(
      parse([
        {
          id: "mimo",
          selections: { "Cor do batom": "Tawny Nude" },
          quantity: 1,
        },
      ]),
    ).toEqual([]);
  });

  it("valor de select fora da lista → descarta", () => {
    expect(
      parse([
        {
          id: "banho",
          selections: { Fragrância: "Lavanda & Coco" },
          quantity: 1,
        },
      ]),
    ).toEqual([]);
  });

  it("cor obrigatória faltando → descarta", () => {
    expect(
      parse([
        {
          id: "boca",
          selections: { "Cor do batom nude": "Belissimo Nude" },
          quantity: 1,
        },
      ]),
    ).toEqual([]);
    expect(parse([{ id: "mimo", selections: {}, quantity: 1 }])).toEqual([]);
  });

  it("kit com select salvo sem esse valor → descarta", () => {
    expect(parse([{ id: "encanto", selections: {}, quantity: 1 }])).toEqual([]);
  });

  it("opção que o kit não tem → descarta", () => {
    expect(
      parse([
        {
          id: "toque",
          selections: { "Cor do batom": "Red Alert" },
          quantity: 1,
        },
      ]),
    ).toEqual([]);
    expect(
      parse([
        {
          id: "mimo",
          selections: { ...RED, Fragrância: "Lavanda & Coco" },
          quantity: 1,
        },
      ]),
    ).toEqual([]);
  });

  it("linha válida com select e cor é restaurada", () => {
    expect(
      parse([
        {
          id: "encanto",
          selections: { Fragrância: "Lavanda & Coco" },
          quantity: 3,
        },
      ]),
    ).toEqual([
      {
        kitId: "encanto",
        selections: { Fragrância: "Lavanda & Coco" },
        quantity: 3,
      },
    ]);
  });
});

describe("parseStoredCart: quantidades", () => {
  it("quantidade 150 → 99", () => {
    expect(
      parse([{ id: "mimo", selections: RED, quantity: 150 }])[0]?.quantity,
    ).toBe(99);
  });

  it("duas linhas iguais com 60 e 70 → uma linha com 99", () => {
    const cart = parse([
      { id: "mimo", selections: RED, quantity: 60 },
      { id: "mimo", selections: RED, quantity: 70 },
    ]);
    expect(cart).toEqual([{ kitId: "mimo", selections: RED, quantity: 99 }]);
  });

  it("duas linhas iguais com 2 e 3 → uma linha com 5", () => {
    const cart = parse([
      { id: "mimo", selections: RED, quantity: 2 },
      { id: "mimo", selections: RED, quantity: 3 },
    ]);
    expect(cart).toEqual([{ kitId: "mimo", selections: RED, quantity: 5 }]);
  });

  it("opções diferentes continuam em linhas distintas", () => {
    const cart = parse([
      { id: "mimo", selections: RED, quantity: 1 },
      {
        id: "mimo",
        selections: { "Cor do batom": "Peach Party" },
        quantity: 1,
      },
    ]);
    expect(cart).toHaveLength(2);
  });
});

describe("serializeCart / ida e volta", () => {
  it("serializa e restaura o mesmo pedido", () => {
    const cart: Cart = [
      { kitId: "mimo", selections: RED, quantity: 2 },
      { kitId: "toque", selections: {}, quantity: 1 },
    ];
    expect(parseStoredCart(serializeCart(cart), GIFT_KITS)).toEqual(cart);
  });
});

describe("readStoredCart / writeStoredCart", () => {
  it("lê do storage pela chave versionada", () => {
    const storage = memoryStorage(
      JSON.stringify([{ id: "toque", selections: {}, quantity: 4 }]),
    );
    expect(readStoredCart(() => storage, GIFT_KITS)).toEqual([
      { kitId: "toque", selections: {}, quantity: 4 },
    ]);
  });

  it("grava e a leitura seguinte devolve o mesmo pedido", () => {
    const storage = memoryStorage();
    const cart: Cart = [{ kitId: "mimo", selections: RED, quantity: 1 }];

    expect(writeStoredCart(() => storage, cart)).toBe(true);
    expect(storage.data.has(CART_STORAGE_KEY)).toBe(true);
    expect(readStoredCart(() => storage, GIFT_KITS)).toEqual(cart);
  });

  it("getItem lançando erro → [] sem exceção", () => {
    expect(readStoredCart(() => throwingStorage, GIFT_KITS)).toEqual([]);
  });

  it("setItem lançando erro → false sem exceção", () => {
    expect(
      writeStoredCart(
        () => throwingStorage,
        [{ kitId: "toque", selections: {}, quantity: 1 }],
      ),
    ).toBe(false);
  });

  it("acessar o próprio storage lançando (getter) → tolerado", () => {
    const failingGetter = (): StorageLike => {
      throw new Error("SecurityError");
    };
    expect(readStoredCart(failingGetter, GIFT_KITS)).toEqual([]);
    expect(writeStoredCart(failingGetter, [])).toBe(false);
  });

  it("conteúdo corrompido salvo → []", () => {
    const storage = memoryStorage("não é json");
    expect(readStoredCart(() => storage, GIFT_KITS)).toEqual([]);
  });
});

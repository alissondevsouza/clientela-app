import type { GiftKit } from "../../content/gift-catalog";

// Limite por linha: evita mensagem absurda e URL do wa.me gigante (RF-17).
export const MAX_LINE_QUANTITY = 99;

// Escolhas da cliente: nome da opção (rótulo do select ou do seletor de cor)
// → valor escolhido (texto do select ou nome da amostra).
export type CartSelections = Readonly<Record<string, string>>;

export type CartLine = {
  kitId: string;
  selections: CartSelections;
  quantity: number;
};

export type Cart = readonly CartLine[];

export type ResolvedSelections =
  | { status: "ok"; selections: CartSelections }
  | { status: "missing"; optionLabel: string };

export type AddKitResult =
  | { status: "added"; cart: Cart }
  | { status: "missing"; optionLabel: string }
  | { status: "limit" };

export type CartTotals = {
  itemCount: number;
  totalCents: number;
  savingsCents: number;
};

// Identifica a linha: mesmo kit + mesmas escolhas = mesma linha (RF-06). A
// ordenação das chaves torna a identidade independente da ordem de inserção.
export function buildLineKey(
  kitId: string,
  selections: CartSelections,
): string {
  const entries = Object.entries(selections).toSorted(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return JSON.stringify([kitId, entries]);
}

export function lineKeyOf(line: CartLine): string {
  return buildLineKey(line.kitId, line.selections);
}

// Mantém só as opções que o kit realmente tem e exige que todas estejam
// preenchidas com um valor existente no catálogo atual. A primeira opção
// faltante (select antes das cores, na ordem do kit) é devolvida pelo rótulo.
export function resolveSelections(
  kit: GiftKit,
  selections: CartSelections,
): ResolvedSelections {
  const resolved: Record<string, string> = {};

  if (kit.select) {
    const value = selections[kit.select.label];
    if (value === undefined || !kit.select.options.includes(value)) {
      return { status: "missing", optionLabel: kit.select.label };
    }
    resolved[kit.select.label] = value;
  }

  for (const pick of kit.picks ?? []) {
    const value = selections[pick.label];
    if (
      value === undefined ||
      !pick.swatches.some((swatch) => swatch.name === value)
    ) {
      return { status: "missing", optionLabel: pick.label };
    }
    resolved[pick.label] = value;
  }

  return { status: "ok", selections: resolved };
}

export function addKit(
  cart: Cart,
  kit: GiftKit,
  selections: CartSelections,
): AddKitResult {
  const resolved = resolveSelections(kit, selections);
  if (resolved.status === "missing") {
    return resolved;
  }

  const key = buildLineKey(kit.id, resolved.selections);
  const existing = cart.find((line) => lineKeyOf(line) === key);

  if (!existing) {
    return {
      status: "added",
      cart: [
        ...cart,
        { kitId: kit.id, selections: resolved.selections, quantity: 1 },
      ],
    };
  }
  if (existing.quantity >= MAX_LINE_QUANTITY) {
    return { status: "limit" };
  }
  return {
    status: "added",
    cart: cart.map((line) =>
      line === existing ? { ...line, quantity: line.quantity + 1 } : line,
    ),
  };
}

export function incrementLine(cart: Cart, lineKey: string): Cart {
  return cart.map((line) =>
    lineKeyOf(line) === lineKey
      ? { ...line, quantity: Math.min(line.quantity + 1, MAX_LINE_QUANTITY) }
      : line,
  );
}

// Diminuir de 1 remove a linha (RF-07).
export function decrementLine(cart: Cart, lineKey: string): Cart {
  return cart.flatMap((line) => {
    if (lineKeyOf(line) !== lineKey) {
      return [line];
    }
    return line.quantity <= 1 ? [] : [{ ...line, quantity: line.quantity - 1 }];
  });
}

// Tudo em centavos inteiros (RF-10). Linhas de kit inexistente são ignoradas.
export function cartTotals(cart: Cart, kits: readonly GiftKit[]): CartTotals {
  let itemCount = 0;
  let totalCents = 0;
  let savingsCents = 0;

  for (const line of cart) {
    const kit = kits.find((candidate) => candidate.id === line.kitId);
    if (!kit) {
      continue;
    }
    itemCount += line.quantity;
    totalCents += kit.priceCents * line.quantity;
    if (kit.originalPriceCents !== undefined) {
      savingsCents += (kit.originalPriceCents - kit.priceCents) * line.quantity;
    }
  }

  return { itemCount, totalCents, savingsCents };
}

import { z } from "zod";
import type { GiftKit } from "../../content/gift-catalog";
import {
  buildLineKey,
  type Cart,
  type CartLine,
  MAX_LINE_QUANTITY,
  resolveSelections,
} from "./cart";

export const CART_STORAGE_KEY = "clientela:gift-catalog:cart:v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

// Obtém o storage sob demanda: só ler `window.localStorage` já pode lançar
// (cookies bloqueados), então o acesso fica dentro do try/catch dos helpers.
export type StorageGetter = () => StorageLike;

const storedLineSchema = z.object({
  id: z.string(),
  selections: z.record(z.string(), z.string()),
  quantity: z.number().int().min(1),
});

// Itens são validados um a um: um item ruim não derruba os demais.
const storedListSchema = z.array(z.unknown());

function restoreLine(item: unknown, kits: readonly GiftKit[]): CartLine | null {
  const parsed = storedLineSchema.safeParse(item);
  if (!parsed.success) {
    return null;
  }
  const { id, selections, quantity } = parsed.data;

  const kit = kits.find((candidate) => candidate.id === id);
  if (!kit) {
    return null;
  }

  const resolved = resolveSelections(kit, selections);
  if (resolved.status === "missing") {
    return null;
  }
  // Opção salva que o kit não tem mais (ou nunca teve) invalida a linha.
  if (
    Object.keys(selections).length !== Object.keys(resolved.selections).length
  ) {
    return null;
  }

  return {
    kitId: kit.id,
    selections: resolved.selections,
    quantity: Math.min(quantity, MAX_LINE_QUANTITY),
  };
}

export function parseStoredCart(
  raw: string | null,
  kits: readonly GiftKit[],
): Cart {
  if (raw === null) {
    return [];
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }

  const list = storedListSchema.safeParse(json);
  if (!list.success) {
    return [];
  }

  const merged = new Map<string, CartLine>();
  for (const item of list.data) {
    const line = restoreLine(item, kits);
    if (!line) {
      continue;
    }
    const key = buildLineKey(line.kitId, line.selections);
    const existing = merged.get(key);
    merged.set(
      key,
      existing
        ? {
            ...existing,
            quantity: Math.min(
              existing.quantity + line.quantity,
              MAX_LINE_QUANTITY,
            ),
          }
        : line,
    );
  }

  return [...merged.values()];
}

export function serializeCart(cart: Cart): string {
  return JSON.stringify(
    cart.map((line) => ({
      id: line.kitId,
      selections: line.selections,
      quantity: line.quantity,
    })),
  );
}

// Storage indisponível ou lançando erro → pedido só em memória (RF-09). O
// fallback é definido (carrinho vazio / gravação ignorada); a cliente não tem
// o que fazer, então não há log nem aviso.
export function readStoredCart(
  getStorage: StorageGetter,
  kits: readonly GiftKit[],
): Cart {
  try {
    return parseStoredCart(getStorage().getItem(CART_STORAGE_KEY), kits);
  } catch {
    return [];
  }
}

export function writeStoredCart(
  getStorage: StorageGetter,
  cart: Cart,
): boolean {
  try {
    getStorage().setItem(CART_STORAGE_KEY, serializeCart(cart));
    return true;
  } catch {
    return false;
  }
}

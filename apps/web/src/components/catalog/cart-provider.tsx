"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GIFT_KITS, type GiftKit } from "@/content/gift-catalog";
import {
  addKit,
  type Cart,
  type CartSelections,
  type CartTotals,
  cartTotals,
  decrementLine,
  incrementLine,
  MAX_LINE_QUANTITY,
} from "@/lib/catalog/cart";
import { readStoredCart, writeStoredCart } from "@/lib/catalog/cart-storage";

const TOAST_DURATION_MS = 1700;
const TOAST_FADE_MS = 300;

const MESSAGE_LIMIT = `Limite de ${MAX_LINE_QUANTITY} unidades por item`;

type ToastState = { text: string; visible: boolean; id: number };

type CartContextValue = {
  whatsappPhone: string;
  cart: Cart;
  totals: CartTotals;
  // Escolhas atuais do kit, já com a primeira opção do `select` por padrão
  // (como na referência). Não se perdem ao filtrar: vivem aqui, não no card.
  selectionsFor: (kit: GiftKit) => CartSelections;
  setSelection: (kitId: string, label: string, value: string) => void;
  addToCart: (kit: GiftKit) => void;
  incrementCartLine: (lineKey: string) => void;
  decrementCartLine: (lineKey: string) => void;
  clearCart: () => void;
  // Sheet "Meu pedido": abre sozinho a cada kit adicionado, para a cliente ver
  // onde o pedido é finalizado.
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  showToast: (text: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const ToastContext = createContext<ToastState | null>(null);

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error("useCart deve ser usado dentro de CartProvider");
  }
  return value;
}

export function useToastState(): ToastState {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToastState deve ser usado dentro de CartProvider");
  }
  return value;
}

function getBrowserStorage(): Storage {
  return window.localStorage;
}

function withDefaultSelect(
  kit: GiftKit,
  chosen: CartSelections,
): CartSelections {
  const select = kit.select;
  if (!select || chosen[select.label] !== undefined) {
    return chosen;
  }
  const first = select.options[0];
  return first === undefined ? chosen : { ...chosen, [select.label]: first };
}

type CartProviderProps = {
  whatsappPhone: string;
  children: ReactNode;
};

export function CartProvider({ whatsappPhone, children }: CartProviderProps) {
  const [cart, setCart] = useState<Cart>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [choices, setChoices] = useState<
    Readonly<Record<string, CartSelections>>
  >({});
  const [toast, setToast] = useState<ToastState>({
    text: "",
    visible: false,
    id: 0,
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hidratação depois de montar: servidor e primeiro render do cliente partem
  // do pedido vazio (sem mismatch); gravar só depois de hidratar evita
  // sobrescrever o pedido salvo com [].
  useEffect(() => {
    setCart(readStoredCart(getBrowserStorage, GIFT_KITS));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    writeStoredCart(getBrowserStorage, cart);
  }, [cart, hydrated]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  // Timer único: cada aviso cancela o anterior (RF-15).
  const showToast = useCallback(
    (text: string) => {
      clearTimer();
      setToast((previous) => ({ text, visible: true, id: previous.id + 1 }));
      timerRef.current = setTimeout(() => {
        setToast((previous) => ({ ...previous, visible: false }));
        timerRef.current = setTimeout(() => {
          setToast((previous) => ({ ...previous, text: "" }));
          timerRef.current = null;
        }, TOAST_FADE_MS);
      }, TOAST_DURATION_MS);
    },
    [clearTimer],
  );

  const selectionsFor = useCallback(
    (kit: GiftKit) => withDefaultSelect(kit, choices[kit.id] ?? {}),
    [choices],
  );

  const setSelection = useCallback(
    (kitId: string, label: string, value: string) => {
      setChoices((previous) => ({
        ...previous,
        [kitId]: { ...previous[kitId], [label]: value },
      }));
    },
    [],
  );

  const addToCart = useCallback(
    (kit: GiftKit) => {
      const result = addKit(cart, kit, selectionsFor(kit));
      switch (result.status) {
        case "missing":
          showToast(`Escolha: ${result.optionLabel}`);
          return;
        case "limit":
          showToast(MESSAGE_LIMIT);
          return;
        case "added":
          // Sem aviso: o próprio sheet abrindo com o item é a confirmação.
          setCart(result.cart);
          setCartOpen(true);
          return;
      }
    },
    [cart, selectionsFor, showToast],
  );

  const incrementCartLine = useCallback((lineKey: string) => {
    setCart((previous) => incrementLine(previous, lineKey));
  }, []);

  const decrementCartLine = useCallback((lineKey: string) => {
    setCart((previous) => decrementLine(previous, lineKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const totals = useMemo(() => cartTotals(cart, GIFT_KITS), [cart]);

  const value = useMemo<CartContextValue>(
    () => ({
      whatsappPhone,
      cart,
      totals,
      selectionsFor,
      setSelection,
      addToCart,
      incrementCartLine,
      decrementCartLine,
      clearCart,
      isCartOpen,
      setCartOpen,
      showToast,
    }),
    [
      whatsappPhone,
      cart,
      totals,
      selectionsFor,
      setSelection,
      addToCart,
      incrementCartLine,
      decrementCartLine,
      clearCart,
      isCartOpen,
      showToast,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      <ToastContext.Provider value={toast}>{children}</ToastContext.Provider>
    </CartContext.Provider>
  );
}

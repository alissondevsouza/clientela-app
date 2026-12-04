import type { GiftKit } from "../../content/gift-catalog";
import { formatBRL } from "../format";
import type { Cart, CartLine } from "./cart";
import { lineOptionTexts } from "./option-texts";

const HEADER = "*Novo pedido — Catálogo Natal Rosa*";
const INTRO = "Olá, Laís! Quero fazer uma encomenda:";
const FOOTER = "Pode confirmar disponibilidade e prazo?";
// Marcador de opção: 3 espaços + "• " (recuo sob o item numerado no WhatsApp).
const BULLET = "   • ";
const MULTIPLY_SIGN = "x";
const MIN_QUANTITY_FOR_UNIT_PRICE = 2;

function itemBlock(index: number, kit: GiftKit, line: CartLine): string[] {
  const lineTotal = formatBRL(kit.priceCents * line.quantity);
  const block = [
    `*${index}.* ${line.quantity}${MULTIPLY_SIGN} ${kit.name} — ${lineTotal}`,
    ...lineOptionTexts(kit, line).map((text) => `${BULLET}${text}`),
  ];
  if (line.quantity >= MIN_QUANTITY_FOR_UNIT_PRICE) {
    block.push(`${BULLET}${formatBRL(kit.priceCents)} cada`);
  }
  return block;
}

// Mensagem do pedido para o WhatsApp (RF-08). Linhas de kit inexistente são
// ignoradas. Pedido vazio devolve "" (a UI desabilita o envio).
export function buildOrderMessage(
  cart: Cart,
  kits: readonly GiftKit[],
): string {
  const itemLines: string[] = [];
  let itemCount = 0;
  let totalCents = 0;
  let position = 0;

  for (const line of cart) {
    const kit = kits.find((candidate) => candidate.id === line.kitId);
    if (!kit) {
      continue;
    }
    position += 1;
    itemCount += line.quantity;
    totalCents += kit.priceCents * line.quantity;
    itemLines.push(...itemBlock(position, kit, line));
  }

  if (position === 0) {
    return "";
  }

  return [
    HEADER,
    "",
    INTRO,
    "",
    ...itemLines,
    "",
    `*Itens:* ${itemCount}`,
    `*Total:* ${formatBRL(totalCents)}`,
    "",
    FOOTER,
  ].join("\n");
}

import type { GiftKit } from "../../content/gift-catalog";
import type { CartLine } from "./cart";

// Textos de opção de uma linha do pedido (`{opção}: {valor} ({acabamento})`),
// na ordem do kit: select primeiro, depois as cores. Fonte única para a
// mensagem do WhatsApp (RF-08) e para a linha em "Meu pedido".
export function lineOptionTexts(kit: GiftKit, line: CartLine): string[] {
  const texts: string[] = [];

  if (kit.select) {
    const value = line.selections[kit.select.label];
    if (value !== undefined) {
      texts.push(`${kit.select.label}: ${value}`);
    }
  }

  for (const pick of kit.picks ?? []) {
    const value = line.selections[pick.label];
    if (value === undefined) {
      continue;
    }
    const finish = pick.swatches.find(
      (swatch) => swatch.name === value,
    )?.finish;
    texts.push(`${pick.label}: ${value}${finish ? ` (${finish})` : ""}`);
  }

  return texts;
}

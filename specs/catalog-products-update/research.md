---
feature: catalog-products-update
module: web (catálogo público)
phase: research
status: approved
created: 2026-12-04
updated: 2026-12-04
depends_on: [spec.md]
---

# Research: Atualização dos produtos do catálogo público (LP-16)

## Código Existente Relevante

| Arquivo | Linhas | Relevância |
|---------|--------|------------|
| `apps/web/src/content/gift-catalog.ts` | 40–52, 54, 188–457, 468–511 | Tipo `GiftKit` (`originalPriceCents` obrigatório hoje), `BudgetFilterId`, lista `GIFT_KITS` (23), `BUDGET_FILTERS`, `COLOR_GUIDE_SECTIONS` |
| `apps/web/src/content/gift-catalog.test.ts` | todo | Trava 23 kits, preços, rótulos dos 4 filtros e subtítulos do guia — precisa refletir a spec nova |
| `apps/web/src/lib/catalog/filters.ts` | 11–29 | `matchesBudget` com `switch` exaustivo sobre `BudgetFilterId` (limites 10000/15000) |
| `apps/web/src/lib/catalog/filters.test.ts` | 19, 44–121 | Usa os ids `up-to-100`, `100-to-150`, `above-150` e os dados reais |
| `apps/web/src/lib/catalog/cart.ts` | 132–148 | `cartTotals`: `savingsCents += (originalPriceCents - priceCents) * quantity` |
| `apps/web/src/lib/catalog/cart.test.ts` | 189–217 | Testes de economia |
| `apps/web/src/components/catalog/kit-card.tsx` | 105–115 | Bloco de preço ("de" riscado + "economize") |
| `apps/web/src/components/catalog/cart-sheet.tsx` | 106–112 | Caixa do total com "Você economiza" sempre visível |
| `apps/web/src/components/catalog/kit-browser.tsx` | 21–30 | Estado do filtro de orçamento (`BudgetFilterId`), renderiza `BUDGET_FILTERS` — não precisa mudar |
| `apps/web/public/catalog/img/` | — | 23 fotos; faltam as 8 novas |

## Diferenças da referência nova (conferidas)

- `img/`: 8 arquivos novos (900×552); os 23 restantes e os 29 de `sw/` são idênticos (`cmp`) aos publicados.
- Script: `P` ganhou 8 objetos no início, sem `de`; `BUD` ganhou `['80','Até R$ 80']` e `['100','R$ 80 a R$ 100']`; `ok()` com os limites 80/100/150; card usa `'<div class="de"><b>Preço de Natal</b></div>'` quando não há `de`; economia `((p.de||p.por)-p.por)`.
- CSS, textos das seções, paletas (`AT`, `CR`, `MN`, `LN`, `GL`, `LO`, `SB`, `FR`, `PELE`) e guia de cores: sem mudança.
- A referência ainda tem número fixo, "Copiar texto do pedido", toast de "Adicionado" e mensagem simples — tudo isso já foi substituído no app (LP-15, RF-22/23/24) e **não** volta.

## Padrões do Codebase a Seguir

- Dinheiro em centavos inteiros; formatação só com `formatBRL`.
- Módulos de `lib/catalog/*` e `content/*` usam imports relativos (Vitest sem alias `@/`).
- Testes derivam da spec; conteúdo travado por teste (`gift-catalog.test.ts`).
- `switch` exaustivo sobre a união de ids de filtro (sem `default`).

## Gaps Identificados

- `originalPriceCents` precisa virar opcional e os três consumidores (card, totais, testes) tratarem a ausência.
- Lint (`bun run lint`) falha enquanto `novo-catalogo/index.html` existir no working tree: excluir a pasta **temporariamente** no `biome.json` durante o trabalho e reverter antes do commit (mesmo procedimento do LP-15).

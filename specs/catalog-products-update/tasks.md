---
feature: catalog-products-update
module: web (catálogo público)
phase: tasks
status: approved
created: 2026-12-04
updated: 2026-12-04
depends_on: [plan.md]
---

# Tasks: Atualização dos produtos do catálogo público (LP-16)

## Milestone 1: Conteúdo, lógica e UI

- [x] **Task 1.1** — Copiar as 8 fotos novas de `novo-catalogo/img/` para `apps/web/public/catalog/img/`. Em `content/gift-catalog.ts`: `originalPriceCents` opcional; `BudgetFilterId`/`BUDGET_FILTERS` com 5 faixas; 8 kits novos no início de `GIFT_KITS` (RF-01, RF-02); subtítulos do guia (RF-08); `catalogSection.noDiscountLabel = "Preço de Natal"`. Atualizar `gift-catalog.test.ts` conforme os critérios de aceite de RF-01, 02, 03, 07 (rótulos) e 08.
  - Arquivos: `apps/web/public/catalog/img/*.jpg` (8), `apps/web/src/content/gift-catalog.ts`, `gift-catalog.test.ts`
  - Dependências: nenhuma · Paralelizável: não
  - Verificação: `bunx vitest run apps/web/src/content/gift-catalog.test.ts` verde; `cmp` das 8 fotos. O typecheck só volta a ficar verde no checkpoint 1.5 (os consumidores mudam nas tasks 1.2–1.4)
- [x] **Task 1.2** — `lib/catalog/filters.ts` com as faixas do RF-07 (`ENTRY_BUDGET_LIMIT_CENTS = 8_000`) + `filters.test.ts` (limites 8000/8001/10000/10001/15000/15001, combinação com categoria, dados reais de "Até 80").
  - Arquivos: `apps/web/src/lib/catalog/filters.ts`, `filters.test.ts`
  - Dependências: 1.1 · Paralelizável: sim (com 1.3)
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/filters.test.ts` verde
- [x] **Task 1.3** — `lib/catalog/cart.ts`: economia ignora kit sem preço "de" (RF-05) + casos novos em `cart.test.ts`.
  - Arquivos: `apps/web/src/lib/catalog/cart.ts`, `cart.test.ts`
  - Dependências: 1.1 · Paralelizável: sim
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/cart.test.ts` verde
- [x] **Task 1.4** — `kit-card.tsx`: sem preço "de" mostra `noDiscountLabel` com as classes do "economize" (RF-04). `cart-sheet.tsx`: "Você economiza" só com `savingsCents > 0` (RF-06).
  - Arquivos: `apps/web/src/components/catalog/kit-card.tsx`, `cart-sheet.tsx`
  - Dependências: 1.1, 1.3 · Paralelizável: não
  - Verificação: `bun run typecheck` limpo
- [x] **Task 1.5** — Checkpoint: `bun run lint`, `bun run typecheck`, `bun run test` verdes (com `novo-catalogo` excluído temporariamente no `biome.json`).
  - Dependências: 1.1–1.4

## Milestone 2: Fechamento

- [x] **Task 2.1** — Graduação: linha do catálogo em `project-memory/03-features.md` (31 kits / LP-16), roadmap `[R]`, `progress.md`.
  - Dependências: QA aprovada
- [x] **Task 2.2** — Com o lint já provado verde com a exclusão (cobre todos os arquivos versionados), reverter a exclusão temporária do `biome.json` (`git diff biome.json` vazio) e commitar na branch de trabalho (ADR-0030), sem incluir `novo-catalogo/`.
  - Dependências: 2.1

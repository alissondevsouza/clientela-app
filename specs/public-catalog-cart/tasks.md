---
feature: public-catalog-cart
module: web (landing pública)
phase: tasks
status: approved
created: 2026-12-03
updated: 2026-12-03
depends_on: [plan.md]
---

# Tasks: Catálogo público com carrinho (LP-15)

## Milestone 1: Conteúdo e lógica pura

- [x] **Task 1.1** — Copiar `pagina-catalogo-referencia/img/*` e `sw/*` para `apps/web/public/catalog/{img,sw}/`; criar `content/gift-catalog.ts` (tipos, 23 kits em centavos, paletas, fragrâncias, tipos de pele, filtros, seções do guia de cores, textos) e `content/gift-catalog.test.ts`.
  - Arquivos: `apps/web/public/catalog/**`, `apps/web/src/content/gift-catalog.ts`, `apps/web/src/content/gift-catalog.test.ts`
  - Dependências: nenhuma
  - Paralelizável: não
  - Verificação: `bunx vitest run apps/web/src/content/gift-catalog.test.ts` verde
  - Implementado por: clientela-implementer (M1)
- [x] **Task 1.2** — `lib/catalog/filters.ts` + teste (RF-04: 4 faixas com limites 10000/15000, categorias, combinação E, vazio).
  - Arquivos: `apps/web/src/lib/catalog/filters.ts`, `filters.test.ts`
  - Dependências: Task 1.1 · Paralelizável: sim (com 1.3, 1.6)
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/filters.test.ts` verde
  - Implementado por: clientela-implementer (M1)
- [x] **Task 1.3** — `lib/catalog/cart.ts` + teste (RF-06, 07, 10, 17: `buildLineKey`, `addKit` com união `added`/`missing`/`limit`, incremento/decremento, totais em centavos, limite 99).
  - Arquivos: `apps/web/src/lib/catalog/cart.ts`, `cart.test.ts`
  - Dependências: Task 1.1 · Paralelizável: sim
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/cart.test.ts` verde
  - Implementado por: clientela-implementer (M1)
- [x] **Task 1.4** — `lib/catalog/order-message.ts` + teste (RF-08: comparação caractere a caractere dos 5 casos).
  - Arquivos: `apps/web/src/lib/catalog/order-message.ts`, `order-message.test.ts`
  - Dependências: Task 1.3 · Paralelizável: não
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/order-message.test.ts` verde
  - Implementado por: clientela-implementer (M1)
- [x] **Task 1.5** — `lib/catalog/cart-storage.ts` + teste (RF-09, 12: parser Zod, revalidação contra o catálogo, clamp, soma de duplicatas, storage que lança erro → `[]`/no-op).
  - Arquivos: `apps/web/src/lib/catalog/cart-storage.ts`, `cart-storage.test.ts`
  - Dependências: Task 1.3 · Paralelizável: não
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/cart-storage.test.ts` verde
  - Implementado por: clientela-implementer (M1)
- [x] **Task 1.6** — `lib/catalog/phone-display.ts` + teste (RF-18).
  - Arquivos: `apps/web/src/lib/catalog/phone-display.ts`, `phone-display.test.ts`
  - Dependências: nenhuma · Paralelizável: sim
  - Verificação: `bunx vitest run apps/web/src/lib/catalog/phone-display.test.ts` verde; ao fim do milestone `bun run lint && bun run typecheck && bun run test`
  - Implementado por: clientela-implementer (M1)

## Milestone 2: Página e componentes

- [x] **Task 2.1** — Base visual: tokens `catalog-*` e regra `body:has([data-catalog-root])` em `globals.css`; `app/(catalog)/layout.tsx` (fontes Cardo/Poppins); `swatch.tsx`.
  - Arquivos: `apps/web/src/app/globals.css`, `apps/web/src/app/(catalog)/layout.tsx`, `apps/web/src/components/catalog/swatch.tsx`
  - Dependências: Task 1.1 · Paralelizável: não
  - Verificação: `bun run lint && bun run typecheck` limpos
  - Implementado por: clientela-implementer (M2)
- [x] **Task 2.2** — Seções estáticas (server): `catalog-hero`, `catalog-about`, `color-guide`, `how-to-order` (telefone/links via `WHATSAPP_PHONE`), `catalog-footer`; `catalogo/page.tsx` compondo as seções, com metadata completa; `opengraph-image.jpg` + `.alt.txt`; `/catalogo` no `sitemap.ts`. Fecha: RF-01, RF-02 (seções estáticas), RF-18, RF-19, RF-21 (b, c).
  - Arquivos: `apps/web/src/components/catalog/{catalog-hero,catalog-about,color-guide,how-to-order,catalog-footer}.tsx`, `apps/web/src/app/(catalog)/catalogo/{page.tsx,opengraph-image.jpg,opengraph-image.alt.txt}`, `apps/web/src/app/sitemap.ts`
  - Dependências: Tasks 2.1 e 1.6 · Paralelizável: não
  - Verificação: `bun run build` lista `/catalogo` como estática; servindo o build, `curl` de `/catalogo` mostra `<title>` exato, canonical, `og:*` (incl. `og:image` ≠ da home e respondendo 200), telefone formatado e `href` do "Chamar no WhatsApp"; `curl` de `/sitemap.xml` contém `/catalogo`
  - Implementado por: clientela-implementer (M2)
- [x] **Task 2.3** — `cart-provider.tsx` (contexto: pedido via `lib/catalog/cart`, escolhas de cor e de `select` por kit, toast com timer único, hidratação do storage após montar, gravação só depois de hidratar) + `catalog-toast.tsx`; envolver as seções em `page.tsx`. Fecha: RF-09, RF-12 (integração), RF-15.
  - Arquivos: `apps/web/src/components/catalog/cart-provider.tsx`, `catalog-toast.tsx`, `apps/web/src/app/(catalog)/catalogo/page.tsx`
  - Dependências: Tasks 1.3, 1.5, 2.2 · Paralelizável: não
  - Verificação: lint + typecheck limpos; página abre sem erro de console/hidratação com storage vazio, corrompido e indisponível
  - Implementado por: clientela-implementer (M2)
- [x] **Task 2.4** — `catalog-top-bar.tsx` (marca + "Meu pedido" com contador) e `cart-sheet.tsx` (linhas, − / + com nome acessível, total, economia, WhatsApp, copiar, limpar, vazio, desabilitados); ligar em `page.tsx`. Fecha: RF-07, RF-08, RF-13, RF-14, RF-17 (UI), RF-21 (d).
  - Arquivos: `apps/web/src/components/catalog/catalog-top-bar.tsx`, `cart-sheet.tsx`, `apps/web/src/app/(catalog)/catalogo/page.tsx`
  - Dependências: Tasks 2.3 e 1.4 · Paralelizável: não
  - Verificação: lint + typecheck limpos; no navegador, abrir/fechar o sheet por `Esc`, fundo e "×"; com pedido vazio os dois botões estão desabilitados
  - Implementado por: clientela-implementer (M2)
- [x] **Task 2.5** — `kit-browser.tsx`, `filter-chips.tsx`, `kit-card.tsx`, `color-picker-sheet.tsx` (filtros, grade, card com `select` rotulado e botões de cor, seletor marcar/confirmar/descartar, adicionar com os três avisos); ligar em `page.tsx`. Fecha: RF-04, RF-05, RF-06, RF-11, RF-16, RF-20, RF-21 (a).
  - Arquivos: `apps/web/src/components/catalog/{kit-browser,filter-chips,kit-card,color-picker-sheet}.tsx`, `apps/web/src/app/(catalog)/catalogo/page.tsx`
  - Dependências: Tasks 2.4 e 1.2 · Paralelizável: não
  - Verificação: `bun run lint && bun run typecheck && bun run test && bun run build` verdes; no navegador: escolher cor → adicionar → abrir pedido → link do WhatsApp com a mensagem
  - Implementado por: clientela-implementer (M2)

## Milestone 3: Validação de navegador (fase QA)

- [x] **Task 3.1** — Script Playwright avulso (fora do repositório, no diretório temporário da sessão) em 320/375/1280px contra o build de produção (`next build` + servidor standalone): executa **todo critério de aceite não coberto por teste de unidade** — os marcados "No navegador", "No HTML do build" e os de RF-01 (200 sem cookie e sem a API no ar), RF-02 (estilos computados × referência), RF-03 (igualdade de conteúdo extraído × referência), RF-16, RF-19 e RF-21 —, compara medidas/screenshot com a referência (`file://…/pagina-catalogo-referencia/index.html`) e registra comandos + saída em `validate.md`.
  - Arquivos: `specs/public-catalog-cart/validate.md`
  - Dependências: Milestone 2
  - Paralelizável: não
  - Verificação: cada critério executado com resultado PASS/FAIL explícito em `validate.md`
  - Implementado por: clientela-implement-verifier (nunca o implementer)
  - Resultado (rodada 1, 2026-12-03): todos os critérios executados contra o standalone; 3 FAIL (RF-02 altura do catálogo em 1280px por fotos cortadas, RF-21 âncora em 320px, RF-08 testes de unidade parciais) — ver `validate.md` e `review.md` (REPROVADO)
  - Resultado (rodada 2, 2026-12-03, revisor novo): todos os critérios executados de novo contra o standalone, em 300–1280px; **todos PASS**. Os 3 FAIL da rodada 1 e o alerta do brilho foram resolvidos sem regressão; restam 3 sugestões opcionais — ver `validate.md` e `review.md` (APROVADO)

## Ordem de Execução

M1 (1.1 → {1.2, 1.3, 1.6} → 1.4 → 1.5) → M2 (2.1 → 2.2 → 2.3 → 2.4 → 2.5) → M3 (QA). Checkpoint lint + typecheck + testes ao fim de cada milestone.

## Definition of Done (agregado)
- [ ] Todos os critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos
- [ ] `bun run test` verde
- [ ] `bun run build` ok
- [ ] Validação de navegador (Task 3.1) registrada em `validate.md`, sem critério FAIL
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`

---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: tasks
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [plan.md]
---

# Tasks: Área de Relatórios do CRM

## Milestone 1: Contrato compartilhado e utilitários da API

- [x] **Task 1.1** — Contrato de relatórios em `packages/shared`: enums de `sort`/`order`, construtor de schema de query (paginação + `from`/`to`/`search`/`sort`/`order`, faixa de datas, `from <= to`, mensagens pt-BR inclusive para parâmetro repetido), schemas de resposta dos três relatórios e tipos inferidos; `resolveReportPeriod(query, todayIso)` (RF-04, plan D15); exportar no `index.ts`. Testes unitários cobrindo os critérios de RF-02/RF-03/RF-04.
  - Arquivos: `packages/shared/src/reports.ts`, `packages/shared/src/reports.test.ts`, `packages/shared/src/index.ts`
  - Dependências: nenhuma
  - Paralelizável: sim (com 1.2)
  - Verificação: `bun run test packages/shared/src/reports.test.ts` verde; `bun run typecheck`
  - Implementado por: clientela-implementer #1 (2026-12-22)
- [x] **Task 1.2** — Utilitários da API: `toSafeInteger` em `lib/safe-integer.ts` e `escapeLikePattern` em `lib/like-pattern.ts`, com testes unitários (limite de inteiro seguro; escape de `%`, `_`, `\`). Promover `soldScopeConditions` + tipo de bounds para `db/derived-expressions.ts` e fazer `dashboard-performance.repository.ts` importar de lá, **sem** mudar comportamento nem tocar em testes existentes.
  - Arquivos: `apps/api/src/lib/safe-integer.ts` (+test), `apps/api/src/lib/like-pattern.ts` (+test), `apps/api/src/db/derived-expressions.ts`, `apps/api/src/modules/dashboard/dashboard-performance.repository.ts`
  - Dependências: nenhuma
  - Paralelizável: sim (com 1.1)
  - Verificação: testes novos verdes; `bun run test apps/api/src/modules/dashboard apps/api/src/db` verde sem alteração de asserts
  - Implementado por: clientela-implementer #2 (2026-12-22)  - Implementado por:

## Milestone 2: API — módulo `reports`

- [x] **Task 2.1** — Esqueleto do módulo `reports` e composição: `reports.service.ts` (port do repository, relógio injetado, resolução de período via `resolveReportPeriod` + `periodBoundsUtc`), `reports.repository.ts` (factory, transação read-only `repeatable read`, helpers de ordenação por mapa fechado e de busca com escape), `reports.routes.ts` com as três rotas registradas e validadas pelo schema compartilhado, composição em `app.ts`/`index.ts` e `reportsService` passado nos 13 arquivos de teste que chamam `createApp(` (só a lista de dependências; nenhum assert muda). Nesta task as consultas agregadas ainda não existem: o repository devolve resultado vazio no formato do contrato (listas vazias, totais zerados) para os três relatórios; a Task 2.2 implementa Produtos e a 2.3, Clientes e Vendas. A task termina com: 401 sem token nas três rotas, validação de query (RF-01..RF-04) e teste unitário do service para o período (relógio fixo às 23:30 BRT; `from` futuro sem `to`).
  - Arquivos: `apps/api/src/modules/reports/reports.{service,repository,routes}.ts`, `reports.service.test.ts`, `reports.integration.test.ts`, `apps/api/src/app.ts`, `apps/api/src/index.ts`, arquivos de teste listados por `grep -rl "createApp(" apps/api/src`
  - Dependências: Task 1.1, Task 1.2
  - Paralelizável: não
  - Verificação: `bun run test apps/api/src/modules/reports` verde; `bun run lint && bun run typecheck` limpos (typecheck cobre os testes que compõem o app)
  - Implementado por: clientela-implementer #3 (2026-12-22)
- [x] **Task 2.2** — Relatório de **Produtos**: consulta agrupada (mesmo group key do painel), `summary`/`total`, sorts com desempate e `NULLS LAST`, busca por grupo via `HAVING bool_or` com escape. Testes de integração (repository + HTTP) para RF-05..RF-14.
  - Arquivos: os do módulo `reports` (acrescentar), `reports.repository.integration.test.ts` (e factories em `apps/api/test/factories/` só se faltar algo)
  - Dependências: Task 2.1
  - Paralelizável: não
  - Verificação: `bun run test apps/api/src/modules/reports` verde; lint + typecheck
  - Implementado por: clientela-implementer #5 (2026-12-22)
- [x] **Task 2.3** — Relatórios de **Clientes** e **Vendas** no mesmo módulo (consultas, `unlinked`, itens pré-agregados sem N+1, sorts e desempates, instantes em ISO) + testes de integração para RF-15..RF-26 e os testes de reconciliação com `GET /dashboard/performance` (RF-27: totais, ticket médio e as 5 primeiras linhas iguais ao top 5 com empates).
  - Arquivos: os mesmos do módulo `reports` (acrescentar)
  - Dependências: Task 2.2
  - Paralelizável: não
  - Verificação: `bun run test apps/api` verde; lint + typecheck
  - Implementado por: clientela-implementer #7 (2026-12-22)

## Milestone 3: Web — área `/crm/reports`

- [x] **Task 3.1** — Helpers puros e client tipado: `reports-api.ts`, `reports-params.ts` (parser "nunca lança", default mês corrente, resolução de período em 4 passos, hrefs, atalhos de período com precedência de marcação, link de cabeçalho com sentido inicial por tipo de coluna, `reportViewState` — vazio/redirect/conteúdo —, textos de vazio por relatório, nota de vendas sem cliente, textos de contagem/paginação), `reports-format.ts`, `reports-links.ts`; navegação (`mobile` flag + item "Relatórios" + filtro em `CrmMobileNav` + navegação desktop compacta abaixo de `lg`). Testes unitários de RF-29, RF-30, RF-31, RF-32, RF-34, RF-35, RF-36, RF-37.
  - Arquivos: `apps/web/src/lib/reports-*.ts` (+tests), `apps/web/src/components/crm/nav-items.ts` (+test), `apps/web/src/components/crm/crm-nav.tsx` (`crm-header.tsx` só se necessário)
  - Dependências: Task 1.1
  - Paralelizável: sim (com Milestone 2)
  - Verificação: `bun run test apps/web/src/lib apps/web/src/components/crm` verde; typecheck
  - Implementado por: clientela-implementer #4 (2026-12-22)
- [x] **Task 3.2** — Componentes de relatório (`components/reports/*`) e as quatro rotas (`/crm/reports`, `products`, `clients`, `sales`) com `loading.tsx`/`error.tsx`; estados vazio/erro (Clientes: nota de vendas sem cliente também no vazio) e redirecionamento de página além do fim; nenhum `"use client"` fora dos `error.tsx` (Client Components obrigatórios do Next); mobile-first (cartões < `md`, tabela `md+`); acessibilidade (RF-28, RF-31..RF-35, RF-37..RF-39).
  - Arquivos: `apps/web/src/components/reports/*`, `apps/web/src/app/(crm)/crm/reports/**`
  - Dependências: Task 3.1, Task 2.3
  - Paralelizável: não
  - Verificação: lint + typecheck + `bun run --filter @clientela/web build` verde
  - Implementado por: clientela-implementer #6 (2026-12-22)
- [x] **Task 3.3** — Home: "Ver tudo →" nos cards "Mais vendidos" e "Melhores clientes" (com o período resolvido) e link "Relatórios" em linha própria acima do `Suspense` do bloco Desempenho, só no `page.tsx` (RF-36), sem alterar o top 5.
  - Arquivos: `apps/web/src/components/dashboard/top-lists.tsx`, `apps/web/src/components/dashboard/performance-section.tsx`, `apps/web/src/app/(crm)/crm/page.tsx`
  - Dependências: Task 3.1
  - Paralelizável: sim (com 3.2)
  - Verificação: lint + typecheck + build da web
  - Implementado por: clientela-implementer #6 (2026-12-22)

- [x] **Task 3.4** — Verificação de runtime (build de produção da web + API com banco local semeado): roteiro em 375px, 768px, 1024px e desktop largo — sem rolagem horizontal da página; cabeçalho desktop sem quebra/transbordo; cartões no mobile e tabela em `md+`; atalhos, busca, ordenação (select e cabeçalhos) e paginação produzindo as URLs esperadas (links e formulário GET nativos); saudação do cabeçalho legível em 1024px; "Ver tudo →" da home levando ao relatório com os mesmos números; link "Relatórios" visível com o bloco Desempenho em erro; estados vazio (com e sem busca; Clientes em período só com vendas sem cliente), página além do fim e erro (API fora do ar, sem stack; religar a API e clicar em "Tentar novamente" ⇒ o relatório carrega); sem cookie ⇒ `/login`. Corrigir o que falhar. O verifier neutro repete o roteiro na fase de QA.
  - Arquivos: os de 3.1–3.3, se houver correção
  - Dependências: Task 3.2, Task 3.3
  - Paralelizável: não
  - Verificação: roteiro executado e resultado anotado no `progress.md`
  - Implementado por: clientela-implementer #8 (2026-12-22)

## Ordem de Execução

M1 (1.1 ∥ 1.2) → M2 (2.1 → 2.2 → 2.3) ∥ Task 3.1 → 3.2 ∥ 3.3 → 3.4. Ao fim de cada milestone: `bun run lint && bun run typecheck && bun run test`.

## Definition of Done (agregado)
- [ ] Todos os critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos nos módulos afetados
- [ ] `bun run test` (incluindo integração) verde
- [ ] Build dos módulos afetados ok
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`

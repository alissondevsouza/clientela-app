---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: research
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md]
---

# Research: Área de Relatórios do CRM

## Código Existente Relevante

| Arquivo | Linhas | Relevância |
|---------|--------|------------|
| `apps/api/src/modules/dashboard/dashboard.service.ts` | 248, 313–370 | `TOP_LIST_LIMIT = 5`; `getPerformance` mostra o padrão: relógio injetado → `todayLocalIso` → `periodBoundsUtc` → repository. `InvalidDashboardPeriodError` (422) |
| `apps/api/src/modules/dashboard/dashboard-performance.repository.ts` | 45–75, 205–300 | `soldScopeConditions` (escopo Vendido — hoje **privado** do módulo), `toSafeInteger`, `metrics` (Vendido/lucro), `topProducts` (group key `COALESCE(product_id::text, 'snapshot:' \|\| product_name)`, nome atual via LEFT JOIN), `topClients` (INNER JOIN `clients`) |
| `apps/api/src/modules/dashboard/dashboard.routes.ts` | todo | Padrão de rota: `createConsultantResolver(authService)` + schema Zod de `packages/shared` em `query` |
| `apps/api/src/db/derived-expressions.ts` | todo | Lar das regras SQL compartilhadas entre módulos (precedente do ADR-0026 item 8) |
| `apps/api/src/modules/clients/clients.repository.ts` | 29–45 | Busca `ILIKE %termo%` **sem** escapar curingas (não copiar — RF-08 exige literal) |
| `apps/api/src/app.ts`, `apps/api/src/index.ts` | 32–64, 84–107 | Composition root: onde instanciar repository/service e plugar as rotas |
| `apps/api/test/factories/*`, `apps/api/test/helpers/pg-container.ts` | — | Factories e Postgres real (Testcontainers, em UTC) para integração |
| `packages/shared/src/dashboard-metrics.ts` | 20–28 | `averageTicketCents` (ticket médio da home por `Math.floor`) e `marginPercent` — o relatório segue a mesma regra de ticket |
| `packages/shared/src/pagination.ts` | todo | `paginationQuerySchema` (default 20, máx. 100), `paginated()` |
| `packages/shared/src/sales.ts` | 251–273, 574–615 | `SOLD_ON_MIN_DATE`, `DATE_FILTER_MAX_DATE` (exportado), validação de faixa `soldFrom`/`soldTo` (modelo para `from`/`to`) |
| `packages/shared/src/dashboard-period.ts` | 258, 300–311 | `nextDayIso`, `periodBoundsUtc(startDate, endDateInclusive)`, `addMonthsToYearMonth`, `lastDayOfYearMonth`, `yearMonthOfDate` |
| `packages/shared/src/time.ts` | 101–175 | `APP_TIME_ZONE`, `appLocalDateIso`, `appLocalDateTimeToUtc` |
| `apps/web/src/app/(crm)/crm/sales/page.tsx` + `loading.tsx` + `error.tsx` | — | Modelo de listagem RSC: parse saneado da URL, cookie → token, `redirect("/login")`, formulário GET sem JS, abas em links |
| `apps/web/src/lib/sales-list-params.ts` | 63–125 | Padrão de parser "nunca lança" + `buildSalesListHref` |
| `apps/web/src/lib/sales-api.ts`, `dashboard-api.ts` | — | Client tipado: `deps { fetchImpl, apiUrl, token }`, resultado discriminado `{ ok }`, resposta validada por Zod |
| `apps/web/src/lib/dashboard-links.ts` | 117–127 | `saleHref`, `clientHref`, `productHref` (reusar) |
| `apps/web/src/lib/format.ts` | 14, 50 | `formatBRL`, `formatLocalDateBr` (data no fuso da aplicação) |
| `apps/web/src/components/dashboard/top-lists.tsx`, `performance-section.tsx` | — | Cards "Mais vendidos"/"Melhores clientes" que ganham "Ver tudo →"; a seção tem o período resolvido (`startDate`/`endDate`) |
| `apps/web/src/components/crm/nav-items.ts`, `crm-nav.tsx` | — | `CRM_NAV_ITEMS` única, usada por `CrmMobileNav` (barra inferior, 7 itens, `flex-1`) e `CrmDesktopNav` |

## Padrões do Codebase a Seguir

- Módulo API em três camadas com factories (`createXRepository(db)`, `createXService({ repository, clock })`, `createXRoutes({ service, authService })`); o service define o *port* do repository e os tipos de dados; repository importa os tipos do service.
- Agregados SQL `bigint` voltam como string e passam por `toSafeInteger`.
- Leitura multi-query consistente em transação read-only `repeatable read` (painel — ADR-0026 item 8).
- Rotas de página em inglês (`/crm/sales`, `/crm/products`), rótulos em pt-BR.
- Web: estado na URL, links/GET form sem JS, helpers puros testados (sem jsdom — lesson 2026-09-19), `loading.tsx`/`error.tsx` por rota.
- Lesson 2026-09-23: `LIMIT` sobre ordem diferente da pedida esconde itens — desempate estável obrigatório. Lesson: Postgres não tem `MAX(uuid)` (cast para `text`).
- Lesson 2026-08-06: nunca reexportar Server Action; e Elysia aceita rota duplicada em silêncio (conferir que `/reports/*` é novo).
- Lesson Zod v4: `error` no nível do `z.string()` para parâmetro repetido na URL responder em pt-BR.

## Schemas e Tipos Relevantes

- `sales`: `consultant_id`, `client_id` (nullable, SET NULL), `client_name` (**NOT NULL**, snapshot), `total_cents`, `status` (`open`/`completed`/`canceled`), `sold_at` (timestamptz). Índice `(consultant_id, sold_at)`.
- `sale_items`: `sale_id`, `product_id` (nullable, SET NULL), `product_name` (snapshot), `qty`, `unit_price_cents`, `cost_cents` (snapshot). Índices em `sale_id` e `product_id`.
- `products`: **não há coluna de categoria** — filtro por categoria é inviável sem mudança de schema (fora de escopo).
- `clients`: `name`, `whatsapp` (não exposto nos relatórios).

## Dependências Entre Packages

`packages/shared` (novo `reports.ts`: schemas de query e resposta e resolução pura do período; margem e ticket médio são calculados no SQL — plan.md D7) → consumido por `apps/api` (rotas/service) e `apps/web` (client tipado, parser de URL). Web não importa nada de `db/`.

## Gaps Identificados

- Não existe módulo `reports` na API nem contrato de período **por dia** reutilizável (o do painel é por mês).
- O escopo Vendido é privado do módulo `dashboard` — `soldScopeConditions` precisa ser promovido para `db/derived-expressions.ts` para não ser copiado (RF-27). Há outras duas expressões da mesma regra que **não** usam essa função e ficam como estão: a função `series` de `dashboard-performance.repository.ts` (predicado inline nas CTEs `sold`/`profit`) e `SOLD_SCOPE_STATUSES` em `apps/api/src/modules/sales/sales.service.ts:487` (filtro `status=sold`).
- `AppDeps` (`apps/api/src/app.ts`) tem todos os campos obrigatórios: adicionar `reportsService` exige atualizar os 13 arquivos de teste que chamam `createApp(` (o `tsconfig` da API inclui os testes).
- O conteúdo do CRM é limitado a `max-w-3xl` (`apps/web/src/app/(crm)/layout.tsx:43`) e o cabeçalho a `max-w-5xl` (`crm-header.tsx:19`), com a navegação desktop visível a partir de `md` (768px).
- `toSafeInteger` tem 4 cópias e gatilho de promoção disparado (known-issue) — a 5ª cópia não deve nascer.
- Não há escape de curingas de `LIKE` em nenhum repository.
- Não há componente de tabela/paginação compartilhado na web (shadcn `table` não instalado): a paginação das listagens é feita por links por página.
- Barra inferior mobile não comporta 8 itens em 375px.

## Referências Externas

- ADR-0014 (snapshot de custo), ADR-0018 (fuso), ADR-0025 (`sold_at`), ADR-0026 (Vendido, read-model cross-tabela, drill-down com invariante).
- Skills: `elysia`, `drizzle-postgres`, `zod`, `vitest`, `react`, `tailwindcss`, `shadcn-ui`.

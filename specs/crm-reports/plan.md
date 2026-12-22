---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: plan
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md, research.md]
---

# Plan: Área de Relatórios do CRM

## Decisões Técnicas

| # | Decisão | Justificativa |
|---|---------|---------------|
| D1 | **Módulo novo `apps/api/src/modules/reports/`** (routes/service/repository), read-model cross-tabela por SQL próprio, sem injetar services de `sales`/`products`/`clients`. | Mesmo racional do painel (ADR-0014 item 4, ADR-0026 item 8): relatório é agregação; injetar services traria N+1. Não incha o `dashboard` (já com 3 arquivos grandes) e dá à exportação (entrega 2) um service para reusar. |
| D2 | **Contrato de período por dia** (`from`/`to` `yyyy-mm-dd` inclusivos), próprio dos relatórios, em `packages/shared/src/reports.ts` — não reusa `dashboardPeriodQuerySchema`. | O contrato do painel é por mês e carrega comparação/meta, que relatório não usa. `from`/`to` é o menor contrato que cobre "datas livres" e todos os atalhos; os atalhos viram só links calculados na web. Mesma faixa da listagem de vendas (`SOLD_ON_MIN_DATE`..`DATE_FILTER_MAX_DATE`). |
| D3 | **Defaults assimétricos**: API sem `from`/`to` = tudo até hoje (RF-04); web sem `from`/`to` = mês corrente (RF-30). | A API fica neutra para a exportação; a tela abre no recorte mais útil e barato. A web sempre envia `from`/`to` explícitos à API. |
| D4 | **Escopo Vendido promovido** para `apps/api/src/db/derived-expressions.ts` como `soldScopeConditions(consultantId, bounds)`; `dashboard-performance.repository.ts` passa a importar de lá (remoção da cópia local, sem mudança de comportamento). **Não** são tocadas: a função `series` do mesmo repository (reescreve o predicado inline nas CTEs `sold`/`profit`, em SQL cru) e `SOLD_SCOPE_STATUSES` de `sales.service.ts` (filtro `status=sold`) — ficam registradas em `known-issues.md` na graduação. | RF-27: `reports` não nasce com cópia própria e compartilha o predicado de `metrics`/`topProducts`/`topClients`. Unificar `series` e `sales` exigiria reescrever SQL cru já coberto por invariantes e cruzar a fronteira do módulo `sales` — refactor próprio, fora do escopo. `derived-expressions.ts` já é o lar das regras SQL compartilhadas (ADR-0026 item 8). O tipo de bounds (`{ startUtc, endUtc }`) passa a ser declarado ali. |
| D5 | **`toSafeInteger` promovido** para `apps/api/src/lib/safe-integer.ts`, usado pelo módulo novo. As 4 cópias existentes **não** são tocadas nesta entrega. | Evita a 5ª cópia (gatilho do known-issue já disparado) sem inflar o diff com refactor de 4 módulos; o known-issue é atualizado apontando o destino da migração. |
| D6 | **Agregação com subconsulta/CTE por relatório**: uma consulta de página (ordenada, `LIMIT/OFFSET`) + uma de `summary`/`total`, dentro de **uma transação read-only `repeatable read`**. Vendas: itens pré-agregados por `sale_id` em subconsulta e `LEFT JOIN` (sem N+1). | RF-06/RF-26; snapshot consistente entre página e totais. |
| D7 | **`marginBps` e `avgTicketCents` calculados no SQL** como inteiro: `ROUND(profit::numeric * 10000 / NULLIF(sold, 0))` e `FLOOR(sold::numeric / NULLIF(count, 0))` (ticket médio por `floor`, igual a `averageTicketCents` da home). Ordenação por margem usa a mesma expressão com `NULLS LAST` explícito nos dois sentidos. | Precisa ordenar no banco (paginação); `numeric` só como razão intermediária — nenhum valor monetário é armazenado/trafegado como não-inteiro. Arredondamento "half away from zero" do `ROUND(numeric)` (margem) documentado no teste. |
| D8 | **Ordenação por mapa fechado** `sort → expressão SQL` no repository (objeto `Record<Sort, SQL>`), nunca interpolando a string da query; desempates fixos após a coluna pedida: Produtos → `…, qty DESC, soldCents DESC, nome ASC, groupKey ASC`; Clientes → `…, soldCents DESC, salesCount DESC, nome ASC, clients.id ASC`; Vendas → `…, sold_at DESC, sales.id ASC`. No sort default em `desc` isso reproduz exatamente a ordem de `topProducts`/`topClients` do painel (RF-27). | security.md (SQL só parametrizado) + RF-07 + lesson do `LIMIT`. |
| D9 | **Busca com escape de curingas**: helper `escapeLikePattern` em `apps/api/src/lib/like-pattern.ts` (prefixa `\`, `%` e `_` com barra invertida) e o operador `ilike()` do Drizzle com o termo já escapado como **parâmetro** — a barra invertida é o caractere de escape padrão do `LIKE` no Postgres, então **não** se escreve cláusula `ESCAPE` (escrevê-la num template literal TS como `ESCAPE '\'` geraria `ESCAPE ''`, que desliga o escape). | RF-08; nenhum repository atual escapa. O teste de integração com `%`/`_`/`\` literais prova o comportamento no banco real. |
| D10 | **`lastSoldAt` e `soldAt` trafegam como instante ISO UTC**; a web formata no fuso da aplicação (`formatLocalDateBr`). Agregado cru (`MAX(sold_at)`) não passa pelo mapeamento de coluna do Drizzle e volta como texto no formato do Postgres: o repository converte explicitamente (`.mapWith(sales.soldAt)` ou `new Date(valor).toISOString()`), e a integração HTTP asserta o formato ISO. | ADR-0018 item 4. |
| D11 | **Web: rotas `/crm/reports/*` em inglês**, rótulo "Relatórios". | Convenção existente (`/crm/sales`, `/crm/products`). O pedido citava `/crm/relatorios` como ideia; segue-se o padrão do código. |
| D12 | **Navegação**: `CrmNavItem` ganha `mobile: boolean`; `CrmMobileNav` filtra por ele. "Relatórios" entra com `mobile: false`; os 7 atuais com `true`. Na `CrmDesktopNav`, com 8 itens dentro do cabeçalho `max-w-5xl` (marca + saudação + "Sair"), a navegação fica compacta onde for preciso: ponto de partida = ícones dos itens só a partir de `lg` e padding horizontal menor abaixo de `lg`; o implementer mede em 768px, 1024px e desktop largo e, se ainda transbordar ou a saudação ficar ilegível, reduz mais (ex.: sem ícones em toda largura, ocultar a saudação abaixo de `lg`) — sem alterar a barra mobile. A compactação pode valer também em `lg+` se 8 itens com ícone não couberem em `max-w-5xl` com a saudação legível — decide a medição. O link "Relatórios" da home (RF-36) fica **só** no `page.tsx` da home, em linha própria imediatamente acima do `Suspense` do bloco Desempenho (o título do bloco é renderizado dentro de `PerformanceSection`, então o link não fica dentro dele). | RF-29: 8 itens em 375px dão ~47px por item, menos que o rótulo "Relatórios"; e o acesso mobile não pode depender do sucesso do bloco Desempenho (que devolve `SectionError` antes de renderizar links). |
| D13 | **Um conjunto de componentes genéricos de relatório** em `apps/web/src/components/reports/` (filtros, atalhos de período, cartões de resumo, tabela/cartões responsivos dirigidos por definição de colunas, paginação) + helpers puros em `apps/web/src/lib/reports-*.ts`; cada página só declara colunas e textos. Tudo Server Component (zero `"use client"` em `components/reports/`, `page.tsx` e `loading.tsx`); os `error.tsx` são Client Components por exigência do Next, no padrão dos `error.tsx` existentes (`onClick={reset}`). | Três telas iguais na estrutura; evita triplicar markup e mantém a lógica testável sem jsdom. Sem lib nova (nem shadcn `table`: uma `<table>` com utilitários Tailwind basta). |
| D14 | **Apresentação dupla por CSS**: lista de cartões `md:hidden` + `<table>` `hidden md:table`, geradas da mesma definição de colunas. O conteúdo do CRM é limitado a `max-w-3xl` (~736px úteis) também no desktop: a tabela usa `text-sm`, colunas numéricas alinhadas à direita com `whitespace-nowrap`, nome com `truncate`, dentro de um contêiner `overflow-x-auto` próprio (a página nunca rola na horizontal). Colunas: Produtos 5 (produto, qtd, vendido, lucro, margem); Clientes 5 (cliente, compras, total, ticket médio, última compra); Vendas 6 (data, cliente, itens, total, lucro, situação). O layout do CRM **não** é alargado. | RF-33 sem JS e sem detecção de viewport no servidor. |
| D15 | **Período sem erro de domínio**: formato, faixa fixa e `from <= to` (quando os dois vêm) ficam no Zod. O único caso dependente do relógio — `from` futuro sem `to` — é resolvido no service por `to = max(hoje, from)` (RF-04), função pura `resolveReportPeriod(query, todayIso)` em `packages/shared/src/reports.ts`, testada com relógio fixo. Nenhum erro 422 novo. | Um período futuro é uma consulta legítima e vazia (a faixa já aceita até 2099 quando `to` é informado); tratar só o caso sem `to` como erro seria inconsistente. O service garante `period.from <= period.to` para a exportação herdar. |
| D16 | **Página além do fim** (RF-37): helper puro `reportViewState({ total, page, perPage, search })` devolve `empty-period` \| `empty-search` \| `redirect` (com a última página) \| `content`; a página chama `redirect()` do Next no caso `redirect`. O helper é genérico; o **texto** do `empty-period` é de cada página (Produtos/Clientes/Vendas — RF-37). No relatório de Clientes, a nota de vendas sem cliente (`unlinkedSalesNote(unlinked)`, helper puro) é renderizada em `content` **e** nos estados vazios; os cartões de totais só em `content`. Sentido inicial de ordenação por coluna (texto ⇒ `asc`) é propriedade da definição de colunas na web; a API mantém `order` default `desc`. | Estado vazio decidido por `total`, nunca por `data.length`; lógica testável sem jsdom. |

## Contrato (resumo — fonte de verdade: `packages/shared/src/reports.ts`)

```
reportOrderValues = ["asc","desc"]
productsReportSortValues = ["qty","soldCents","profitCents","marginBps","name"]
clientsReportSortValues  = ["soldCents","salesCount","avgTicketCents","lastSoldAt","name"]
salesReportSortValues    = ["soldAt","totalCents","profitCents","clientName"]

productsReportQuerySchema / clientsReportQuerySchema / salesReportQuerySchema
  = paginationQuerySchema + { from?, to?, search?, sort (default por relatório), order (default "desc") } + refinamentos de faixa e from<=to

productsReportSchema = { period:{from,to}, summary:{productsCount,qty,soldCents,profitCents,marginBps|null}, data:[{productId|null,name,qty,soldCents,profitCents,marginBps|null}], page, perPage, total }
clientsReportSchema  = { period, summary:{clientsCount,salesCount,soldCents,avgTicketCents|null,unlinked:{salesCount,soldCents}}, data:[{clientId,name,salesCount,soldCents,avgTicketCents,lastSoldAt}], page, perPage, total }
salesReportSchema    = { period, summary:{salesCount,soldCents,profitCents,avgTicketCents|null,marginBps|null}, data:[{saleId,soldAt,clientId|null,clientName,itemsQty,totalCents,profitCents,status:"open"|"completed"}], page, perPage, total }
```

Um construtor interno `buildReportQuerySchema(sortValues, defaultSort)` evita triplicar as regras comuns. Exportar tudo por `packages/shared/src/index.ts`.

## Arquivos a Criar/Modificar

### Criar
| Arquivo | Propósito |
|---------|-----------|
| `packages/shared/src/reports.ts` (+ `.test.ts`) | Schemas de query/resposta, enums de sort/order, tipos inferidos, `resolveReportPeriod` (D15) |
| `apps/api/src/lib/safe-integer.ts` (+ `.test.ts`) | `toSafeInteger` compartilhado (D5) |
| `apps/api/src/lib/like-pattern.ts` (+ `.test.ts`) | `escapeLikePattern` (D9) |
| `apps/api/src/modules/reports/reports.service.ts` (+ `.test.ts`) | Resolve período (defaults, relógio), bounds UTC, monta resposta; define o port do repository |
| `apps/api/src/modules/reports/reports.repository.ts` | Consultas agregadas dos três relatórios (D6–D9) |
| `apps/api/src/modules/reports/reports.repository.integration.test.ts` | Agregações, ordenação, busca, paginação, fuso, isolamento |
| `apps/api/src/modules/reports/reports.routes.ts` | `GET /reports/{products,clients,sales}` |
| `apps/api/src/modules/reports/reports.integration.test.ts` | HTTP ponta a ponta: 401, validação, defaults, reconciliação com `/dashboard/performance` (RF-27) |
| `apps/web/src/lib/reports-api.ts` (+ `.test.ts`) | Client tipado dos três endpoints |
| `apps/web/src/lib/reports-params.ts` (+ `.test.ts`) | Parser de URL "nunca lança", construtor de href, atalhos de período, link de cabeçalho, estado vazio, texto de contagem/paginação |
| `apps/web/src/lib/reports-format.ts` (+ `.test.ts`) | Margem em %, ticket/lucro com sinal, nota de vendas sem cliente |
| `apps/web/src/lib/reports-links.ts` (+ `.test.ts`) | `reportsHref`, `productsReportHref(period)`, `clientsReportHref(period)` (home → relatório) |
| `apps/web/src/components/reports/report-filters.tsx` | Atalhos de período + formulário GET (De/Até, busca, ordenar, direção) |
| `apps/web/src/components/reports/report-summary.tsx` | Cartões de totais |
| `apps/web/src/components/reports/report-table.tsx` | Cartões (mobile) + tabela (md+) a partir da definição de colunas; cabeçalhos ordenáveis com `aria-sort` |
| `apps/web/src/components/reports/report-pagination.tsx` | Anterior/Próxima + "Página X de Y" + contagem |
| `apps/web/src/components/reports/report-empty-state.tsx` | Estado vazio (do período ou da busca) |
| `apps/web/src/components/reports/report-skeleton.tsx` | Skeleton compartilhado dos `loading.tsx` |
| `apps/web/src/app/(crm)/crm/reports/page.tsx` | Índice com três cartões |
| `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/page.tsx` + `loading.tsx` + `error.tsx` | As três telas |

### Modificar
| Arquivo | Mudança |
|---------|---------|
| `packages/shared/src/index.ts` | Exportar o contrato de relatórios |
| `apps/api/src/db/derived-expressions.ts` | Ganha `soldScopeConditions` + tipo de bounds (D4) |
| `apps/api/src/modules/dashboard/dashboard-performance.repository.ts` | Importa `soldScopeConditions` de `derived-expressions` (remove a cópia local) |
| `apps/api/src/app.ts`, `apps/api/src/index.ts` | Composição do módulo `reports` (`AppDeps` ganha `reportsService`, obrigatório como os demais) |
| Os 13 arquivos de teste que chamam `createApp(` em `apps/api/src` (`app.test.ts` e 12 `*.integration.test.ts` — listar com `grep -rl "createApp(" apps/api/src`, que devolve também `index.ts`, de produção) | **Somente** a composição do app: passar `reportsService` no objeto de dependências. Nenhum assert, cenário ou expectativa é alterado |
| `apps/web/src/app/(crm)/crm/page.tsx` | Link "Relatórios" fora do `Suspense` do bloco Desempenho (D12) |
| `apps/web/src/components/crm/crm-header.tsx` | Só se necessário para o cabeçalho caber em 768–1024px (D12) |
| `apps/web/src/components/crm/nav-items.ts` (+ teste), `crm-nav.tsx` | Flag `mobile`, item "Relatórios" (D12) |
| `apps/web/src/components/dashboard/top-lists.tsx`, `performance-section.tsx` | "Ver tudo →" nos dois cards, com o período resolvido (RF-36). O link "Relatórios" **não** fica aqui |
| `specs/ROADMAP.md`, `project-memory/*` | Status, ADR e known-issue na graduação |

## Cobertura de Testes (decisão obrigatória)

| Nível | Obrigatório? | Justificativa |
|-------|--------------|---------------|
| Unidade | sim | Schemas Zod do contrato; service (defaults de período com relógio fixo às 23:30 BRT, bounds, montagem da resposta com repository fake); `escapeLikePattern`; `toSafeInteger`; helpers puros da web (parser de URL, hrefs, atalhos, formatação, navegação). |
| Integração (Testcontainers) | **sim** | Contrato novo de API (3 rotas) e leitura de invariante de domínio (Vendido/lucro — invariante 10). Cobre RF-05 (borda de dia com Postgres em UTC), RF-07 (paginação estável com empates), RF-08, RF-09, agregações dos três relatórios e RF-27 (reconciliação com `/dashboard/performance`). A promoção de `soldScopeConditions` (D4) é refactor coberto pela suíte de integração existente do painel (`dashboard-performance*.integration.test.ts`), que deve continuar verde **sem alteração de asserts** — a única mudança permitida nesses arquivos é a composição do `createApp` (novo `reportsService`). |
| E2E | não (sem pendência nova) | Relatórios não estão na lista de fluxos críticos (login, registro de venda, captura de lead). Critérios de UI: helpers puros + verificação de runtime pelo verifier (build de produção, 375px e desktop). A ausência de infra E2E segue como known-issue geral (REL-01). |
| Regressão (BUG-NNN) | n.a. | Não é bug. |

Testes derivam dos critérios de aceite do `spec.md`. Proibido relaxar/alterar asserts de testes existentes (painel ou outros módulos) — neles só muda a lista de dependências passada ao `createApp`.

## Migração de Banco

n.a. — nenhuma mudança de schema.

## Riscos

| Risco | Probabilidade | Mitigação |
|-------|---------------|-----------|
| Refactor D4 alterar o resultado do painel | baixa | Função movida sem mudança; suíte de integração do painel verde sem alteração de asserts |
| Cabeçalho desktop transbordar com 8 itens entre 768 e 1024px | média | Navegação compacta onde for preciso (D12) + verificação de runtime em 768px, 1024px e desktop largo |
| Paginação instável com empates | média | Desempate até chave única (D8) + teste que une todas as páginas |
| Busca por nome de produto dividir/duplicar grupo (filtro antes do `GROUP BY` muda somas quando só parte dos itens do grupo casa — ex.: produto renomeado) | média | Filtrar **o grupo** com técnica única: `HAVING bool_or(products.name ILIKE :termo OR sale_items.product_name ILIKE :termo)` sobre a mesma consulta agrupada (já restrita a consultora + escopo Vendido + período — então só nomes de itens do período contam, RF-13); a consulta de `summary`/`total` agrega sobre a mesma consulta agrupada e filtrada, de modo que a linha encontrada sempre traga os totais completos do produto no período; teste do produto renomeado cobre |
| Soma dos itens ≠ `total_cents` (arredondamento/ajuste) quebrar a reconciliação | baixa | RF-27 compara grandezas de mesma origem: Vendido por `total_cents` (Vendas/Clientes × painel) e lucro por itens (Vendas/Produtos × painel); não se afirma `Σ itens = Σ total` |
| Tabela larga no mobile | média | Cartões empilhados abaixo de `md` (D14) + verificação em 375px |
| `OFFSET` alto em histórico grande | baixa | Porte de consultora individual; índice `(consultant_id, sold_at)`; `perPage` ≤ 100 |
| Nome de cliente em log | baixa | Nenhum log novo com payload; revisão confere |
| Rota duplicada silenciosa no Elysia | baixa | `/reports/*` não existe (grep) + teste HTTP por rota |

## Definition of Done
- [ ] Critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos nos workspaces afetados
- [ ] `bun run test` (incluindo integração) verde
- [ ] Build da web ok
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`

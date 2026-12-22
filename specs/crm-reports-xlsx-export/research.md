---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: research
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md]
---

# Research: Exportação `.xlsx` dos relatórios

## Código Existente Relevante

| Arquivo | Relevância |
|---------|------------|
| `packages/shared/src/reports.ts` | Contrato dos relatórios: construtor interno `buildReportQuerySchema` (paginação + `from`/`to`/`search`/`sort`/`order`), enums de sort, `resolveReportPeriod`, `hasNoControlCharacters`, schemas de resposta/`summary` |
| `apps/api/src/modules/reports/reports.service.ts` | `ReportsRepositoryPort` (`getProductsReport`/`getClientsReport`/`getSalesReport` com `ReportQueryParams { bounds, search, sort, order, limit, offset }`), relógio injetado, resolução de período, `total` derivado do `summary` |
| `apps/api/src/modules/reports/reports.repository.ts` | `readSnapshot` (transação read-only `repeatable read`), `queryProductsReport`/`queryClientsReport`/`querySalesReport` (subconsulta agrupada reusada em página e totais), `sortBy`, `containsPattern`; a consulta de clientes **não** seleciona `whatsapp` |
| `apps/api/src/modules/reports/reports.routes.ts` | Padrão das rotas (`createConsultantResolver`, schema Zod em `query`) |
| `apps/api/src/plugins/error-handler.ts` | Mapa central erro de domínio → HTTP (`InvalidDashboardPeriodError` ⇒ 422 é o modelo); único ponto com log de erro inesperado |
| `apps/api/src/app.ts`, `index.ts` | Composição (`createReportsService({ repository, clock })`) |
| `apps/api/test/factories/*`, `test/helpers/pg-container.ts` | Dados e Postgres real para integração |
| `apps/web/src/lib/reports-params.ts` | `ReportConfig`, `parseReportSearchParams` (nunca lança), `buildReportHref`, `reportViewState` |
| `apps/web/src/lib/reports-links.ts` | Paths e hrefs da área de relatórios |
| `apps/web/src/lib/reports-api.ts` | Client tipado (`deps { fetchImpl, apiUrl, token }`) — modelo para a chamada de exportação |
| `apps/web/src/components/reports/report-screen.tsx` | Monta as três telas (estado vazio/redirect/conteúdo) — recebe o botão e o aviso |
| `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/page.tsx` | Páginas dos relatórios; os `export/route.ts` ficam ao lado |
| `apps/web/src/lib/auth.ts` | `SESSION_COOKIE_NAME`; guard do layout (não roda em Route Handler) |
| `apps/web/src/lib/env.ts` | `loadWebEnv().API_URL` |

## Padrões do Codebase a Seguir

- Service puro com dependências injetadas; erro de domínio em classe nomeada, mapeado no error-handler; nada de `try/catch` por rota.
- Elysia 1.4: handler pode devolver um `Response` nativo (binário + cabeçalhos); cuidado com as lessons (hook global, rota duplicada silenciosa, handler que devolve `undefined`).
- Web: helper puro testável + casca fina; sem jsdom. A web **não tem nenhum Route Handler** hoje (`find apps/web/src/app -name "route.ts"` vazio) — este é o primeiro; `next.config` usa `output: "standalone"`.
- Lesson 2026-08-06 (reexport de Server Action) não se aplica a Route Handler, mas cada `route.ts` deve **declarar** seu próprio `GET` (sem reexport), por prudência e clareza.
- Relatórios usam `<a href>` (ADR-0031 item 7).

## Schemas e Tipos Relevantes

- `clients.whatsapp`: `text NOT NULL`, armazenado sem máscara (só dígitos).
- Linhas e `summary` dos três relatórios (ver `spec.md` de `specs/crm-reports`): valores em centavos inteiros, `marginBps` inteiro ou nulo, instantes ISO UTC.

## Dependências Entre Packages

`packages/shared` (schemas de query de exportação, constantes) → `apps/api` (rotas, service, gerador) e `apps/web` (link e rota de download). Biblioteca de planilha só em `apps/api`.

## Avaliação de biblioteca (docs consultadas via Context7 em 2026-12-22)

| Opção | Prós | Contras |
|---|---|---|
| **`write-excel-file`** (entrada `write-excel-file/node`) | Só escreve `.xlsx` (é tudo o que precisamos); API declarativa por célula (`value`, `type`, `format`, largura de coluna, várias abas, estilo de cabeçalho); `toBuffer()` em memória; pacote pequeno; par leitor do mesmo autor (`read-excel-file`) para os testes | Menos difundida que ExcelJS. Execução sob Bun confirmada nas revisões da spec (4.1.21 em Bun 1.3.14: 10.000 linhas × 6 colunas em ~0,17 s, ~390 KB) |
| `exceljs` | Muito difundida; `workbook.xlsx.writeBuffer()`; `numFmt`, larguras, painel congelado | Pacote grande (leitura, CSV, streaming, imagens que não usamos); árvore de dependências maior; manutenção lenta |
| SheetJS (`xlsx`) | Popular | A versão do registro npm está defasada (distribuição oficial por tarball próprio) — pior para auditoria de dependência |
| Gerar o OOXML/zip à mão | Zero dependência | Reimplementar zip + XML + estilos: risco desproporcional |

## Gaps Identificados

- Nenhuma rota binária na API nem Route Handler na web.
- O port do repository pagina (`limit`/`offset`) e não devolve WhatsApp.
- Não há como a tela exibir um aviso vindo de um redirecionamento (parâmetro de URL de aviso).
- Não há leitor de `.xlsx` para asserts em teste.

## Referências Externas

- ADR-0031 (relatórios), ADR-0018 (fuso), ADR-0012 (auth), `security.md` (LGPD, logs), `core.md` ("nada de dependência nova sem justificativa").
- Docs Context7: `/gitlab_catamphetamine/write-excel-file`, `/exceljs/exceljs`.

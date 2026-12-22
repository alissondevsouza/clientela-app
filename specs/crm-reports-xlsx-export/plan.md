---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: plan
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md, research.md]
---

# Plan: Exportação `.xlsx` dos relatórios

## Decisões Técnicas

| # | Decisão | Justificativa |
|---|---------|---------------|
| D1 | **Biblioteca: `write-excel-file`** (dependência de `apps/api`, import `write-excel-file/node`, `toBuffer()`), e **`read-excel-file`** + **`fflate`** como `devDependencies` de `apps/api` só para os asserts de teste (leitura de valores e inspeção do XML interno). Versões fixadas por `bun add` (lockfile). O implementer consulta a documentação atual (Context7 `/gitlab_catamphetamine/write-excel-file`) antes de codar — não confiar em memória de API. | Só precisamos escrever; API declarativa por célula com tipo/formato atende RF-07/RF-08/RF-12; pacote pequeno. Alternativas em `research.md`. |
| D2 | **Verificação de runtime antecipada (confirmação na Task 1.2)** — a revisão da spec já executou `write-excel-file` 4.1.21 sob Bun 1.3.14 com sucesso (duas abas, negrito, os três formatos, texto literal, data no dia certo; 10.000 linhas em ~0,2 s); a task repete como confirmação com a versão instalada: gerar um arquivo mínimo **sob Bun** (`bun -e`/script descartável fora do repo) e lê-lo de volta, antes de construir o resto. **Plano B pré-aprovado**: se `write-excel-file/node` não funcionar sob Bun (ou não suportar algum item de RF-07/RF-08), usar `exceljs` (`workbook.xlsx.writeBuffer()`) mantendo a mesma interface interna do gerador; registrar a troca no Decisions Log. | A API roda em Bun em produção, os testes em Vitest/Node — a suíte verde não prova o runtime de produção. O gerador fica atrás de uma função própria, então a troca de lib não vaza. |
| D3 | **Gerador puro** `apps/api/src/modules/reports/reports-xlsx.ts`: `buildProductsWorkbook(input)`, `buildClientsWorkbook(input)`, `buildSalesWorkbook(input)` ⇒ `Promise<Uint8Array<ArrayBuffer>>` (tipo aceito como corpo de `Response` sem `as`); entrada = `{ period, search, sort, order, summary, rows, generatedAt }`, com **tipos de entrada declarados no próprio gerador**, estruturalmente compatíveis com as linhas/`summary` de `@clientela/shared` (+ `whatsapp` em clientes) — é o que permite a Task 1.2 rodar em paralelo com a 1.1. Largura explícita por coluna nas duas abas (constantes nomeadas por coluna). Único arquivo que importa a lib. Sem HTTP, sem banco. | RF-15; testável isolado; troca de lib localizada. |
| D4 | **Texto sempre como célula de tipo texto** (tipo `String` explícito por célula, nunca inferido; nenhuma célula de fórmula). WhatsApp idem. Caracteres fora de `Char` do XML 1.0 são removidos pelo gerador, e o padrão de escape `_xHHHH_` do OOXML é neutralizado **pela própria biblioteca** (ela já prefixa `_x005F_`; um segundo prefixo no gerador alteraria o texto — um teste do gerador falha se a biblioteca mudar esse comportamento) (função própria `stripInvalidXmlChars`/`escapeOoxmlText`, para o comportamento não depender da biblioteca nem do plano B). Nos testes, atenção: `read-excel-file` apara espaços nas pontas e não expõe formato/estilo — por isso formatos e negrito são verificados pelo XML interno (`xl/styles.xml`, ausência de `<f>`), descompactando o buffer com `fflate` declarado como **`devDependency` de `apps/api`** (o `node_modules` isolado do Bun não expõe dependência transitiva; nenhuma dependência de produção a mais). | RF-11/RF-12: em `.xlsx` só célula de fórmula é avaliada; o risco clássico de "CSV injection" não se aplica a célula de texto — o teste de leitura prova. |
| D5 | **Dinheiro**: `centavos / 100` como número com formato `"R$" #,##0.00` (negativo com sinal); **margem**: `bps / 10000` com formato `0.0%`; nulo ⇒ célula vazia. Conversão num helper único (`centsToReais`) dentro do gerador. | RF-08. É apresentação (como `formatBRL` na web): banco/contrato seguem em centavos inteiros. Exceção consciente à regra "nunca float", registrada em ADR. |
| D6 | **Datas**: converter o instante ISO para o dia local (`appLocalDateIso`) e gravar célula de data **à meia-noite UTC desse dia** (`new Date(`${dia}T00:00:00.000Z`)`), formato `dd/mm/yyyy`. O teste de leitura confere o dia (casos 23:30 e 00:10 locais). "Gerado em" na aba Resumo é **texto** já formatado no fuso da aplicação (`dd/mm/aaaa hh:mm`). | Data do Excel é serial sem fuso; bibliotecas serializam pelo componente UTC. Se a lib escolhida serializar de outra forma, o teste de leitura acusa e o implementer ajusta dentro do gerador. |
| D7 | **Service**: `createReportsService` ganha `exportMaxRows` (default `REPORT_EXPORT_MAX_ROWS = 10_000`, constante em `packages/shared`) e três métodos `exportProductsReport`/`exportClientsReport`/`exportSalesReport(consultantId, query)` ⇒ `{ filename, content: Uint8Array<ArrayBuffer> }`. Cada um: resolve período (mesma função dos relatórios), chama o repository com `limit = exportMaxRows`, `offset = 0`, compara o total do `summary` com o limite ⇒ `ReportExportTooLargeError(total, max)`; monta o nome do arquivo (função pura `reportExportFilename(kind, period)`), chama o gerador. | RF-05/RF-06: página e totais já saem do mesmo `readSnapshot`, então contagem e linhas são do mesmo snapshot; `limit` no SQL garante que nunca se carregam mais de 10.000 linhas mesmo quando o total excede. |
| D8 | **WhatsApp sem mudar o contrato JSON**: o repository ganha `getClientsExport(consultantId, params)` que reutiliza `queryClientsReport` com a coluna extra `clients.whatsapp` (parâmetro interno da função de consulta), devolvendo linhas `ClientsReportRow & { whatsapp: string }`. `getClientsReport` e o schema `clientsReportSchema` ficam intactos. Produtos e Vendas reutilizam `getProductsReport`/`getSalesReport`. | RF-11 e minimização (ADR-0031 item 5): o dado pessoal extra só existe no caminho de exportação. |
| D9 | **Erro de limite**: `ReportExportTooLargeError` em `apps/api/src/modules/reports/reports.errors.ts`, mapeado no error-handler central para `422` com `code: "REPORT_EXPORT_TOO_LARGE"` e a mensagem do RF-06 (números formatados em pt-BR). O código vai como constante em `packages/shared` para a web reconhecer. | Padrão `api.md`; a web decide o aviso pelo `code`, não pela mensagem. |
| D10 | **Rotas da API**: `GET /reports/{products,clients,sales}/export` em `reports.routes.ts`, com schemas `productsReportExportQuerySchema` etc. (mesmo construtor de `reports.ts`, **sem** paginação; `page`/`perPage` desconhecidos são descartados pelo `z.object` padrão). O handler devolve `new Response(content, { headers })` com os três cabeçalhos do RF-03. Único log permitido: nenhum novo (não adicionar logging). | RF-01..RF-03, RF-14. Conferir por teste HTTP que `/reports/products/export` não colide com `/reports/products` (lesson de rota duplicada). |
| D11 | **Web — três Route Handlers estáticos** `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/export/route.ts`, cada um declarando seu `GET` e delegando a uma função única `handleReportExport(kind, request, deps)` em `apps/web/src/lib/reports-export.ts` (pura em relação a I/O injetado: `{ fetchImpl, apiUrl, token, todayIso }` ⇒ descreve o resultado: `download` \| `redirect`). A casca lê o cookie (`cookies()`), monta as deps e traduz o resultado: `download` ⇒ `new Response(bytes, { headers })`; `redirect` ⇒ `new Response(null, { status: 303, headers: { Location: caminhoRelativo } })`. **Proibido** `NextResponse.redirect` e qualquer URL absoluta montada de `request.url`/`request.nextUrl`: no build standalone com `HOSTNAME=0.0.0.0` (Dockerfile da web, atrás do Caddy) essa base vira `https://0.0.0.0:3000/...` (reproduzido na revisão com Next 16.2.10). `handleReportExport` devolve sempre caminho começando com `/`. A conversão de `URLSearchParams` para o `ReportSearchParams` da tela preserva repetidos como lista (`getAll`: um valor ⇒ string; vários ⇒ array), para o saneamento dar o mesmo resultado que a página. | RF-17..RF-19. Segmento estático em vez de `[report]` dinâmico: evita ambiguidade de roteamento com as pastas `products/`, `clients/`, `sales/` já existentes. Lógica testável sem jsdom nem servidor. |
| D12 | **Repasse do corpo**: a web lê `await response.arrayBuffer()` da API (falha nessa leitura ⇒ resultado `redirect` com aviso `unavailable`) e devolve um `Response` novo com `Content-Type` fixo (constante), `Content-Disposition` **copiado da API somente se casar com o padrão do RF-04** (senão recalculado localmente pela mesma função pura de `packages/shared`) e `Cache-Control: no-store`. Nenhum outro cabeçalho da API é repassado. | Evita repassar cabeçalho arbitrário; arquivos ≤ poucos MB cabem em memória (limite de 10.000 linhas). `reportExportFilename` fica em `packages/shared` para os dois lados. |
| D13 | **Aviso por URL**: parâmetro `exportError` com valores fechados `too-large` \| `unavailable`; helper puro `reportExportNotice(searchParams)` ⇒ texto ou `null`; `ReportParams`/`buildReportHref` não conhecem o parâmetro (logo não o propagam); `report-screen.tsx` renderiza `<p role="alert">` acima dos filtros. O redirecionamento de volta usa `buildReportHref` com os filtros saneados + `exportError`. | RF-18. |
| D14 | **Botão**: `<a href={reportExportHref(config, params)}>` com aparência de botão (`buttonVariants`), `h-11` no mobile, ícone decorativo `Download` (`aria-hidden`), sem atributo `download` (o `Content-Disposition: attachment` já força o download e o redirecionamento de erro continua funcionando). Renderizado por `report-screen.tsx` só no estado `content`. | RF-16/RF-20. Com atributo `download`, um redirecionamento de erro seria salvo como arquivo. |

## Arquivos a Criar/Modificar

### Criar
| Arquivo | Propósito |
|---------|-----------|
| `apps/api/src/modules/reports/reports-xlsx.ts` (+ `.test.ts`) | Gerador puro das três planilhas (D3–D6) |
| `apps/api/src/modules/reports/reports.errors.ts` | `ReportExportTooLargeError` (D9) |
| `apps/api/src/modules/reports/reports-export.integration.test.ts` | HTTP + Postgres real: RF-01..RF-14 |
| `apps/web/src/lib/reports-export.ts` (+ `.test.ts`) | `reportExportHref`, `handleReportExport`, `reportExportNotice` (D11–D14) |
| `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/export/route.ts` | Cascas dos Route Handlers |

### Modificar
| Arquivo | Mudança |
|---------|---------|
| `packages/shared/src/reports.ts` (+ `.test.ts`), `index.ts` | Schemas de query de exportação (sem paginação), `REPORT_EXPORT_MAX_ROWS`, `REPORT_EXPORT_TOO_LARGE_CODE`, `reportExportFilename(kind, period)`, tipo `ReportKind` |
| `apps/api/package.json`, `bun.lock` | `write-excel-file` (dep); `read-excel-file` e `fflate` (devDeps) |
| `apps/api/src/modules/reports/reports.service.ts` (+ `.test.ts`) | `exportMaxRows`, três métodos de exportação, port com `getClientsExport` (D7/D8) |
| `apps/api/src/modules/reports/reports.repository.ts` | `getClientsExport` reutilizando a consulta de clientes com `whatsapp` (D8) |
| `apps/api/src/modules/reports/reports.routes.ts` | Três rotas de exportação (D10) |
| `apps/api/src/plugins/error-handler.ts` (+ teste) | Mapear `ReportExportTooLargeError` ⇒ 422 (D9) |
| `apps/api/src/app.test.ts` e demais testes que montam fakes do port de relatórios | Só se o port novo exigir (fake `noopReportsRepository` ganha o método) — sem mudar asserts |
| `apps/web/src/components/reports/report-screen.tsx` | Botão "Exportar planilha" e aviso `role="alert"` |
| `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/page.tsx` | Repassar `searchParams` crus para o aviso (se `report-screen` ainda não os recebe) |
| `specs/ROADMAP.md`, `project-memory/*` | Status, ADR-0032 (biblioteca + dinheiro decimal na planilha + rota de download), known-issues/lessons na graduação |

## Cobertura de Testes (decisão obrigatória)

| Nível | Obrigatório? | Justificativa |
|-------|--------------|---------------|
| Unidade | sim | Schemas de exportação e `reportExportFilename` (shared); gerador (lendo o arquivo de volta com `read-excel-file`: abas, cabeçalhos, tipos, dinheiro, margem, datas 23:30/00:10, texto literal `=1+1`, nulos vazios, vazio; e inspecionando o XML interno: formatos em `xl/styles.xml`, negrito no cabeçalho, `<cols>` com larguras, ausência de `<f>`, caracteres inválidos removidos); service (fronteira do limite, nome do arquivo, período default com relógio fixo) com repository fake; error-handler; web (`reportExportHref`, `handleReportExport` com `fetch` falso — saneamento, token, repasse, mapa de falhas —, `reportExportNotice`, não propagação do aviso). |
| Integração (Testcontainers) | **sim** | Contrato novo de API (3 rotas binárias). Cobre 401, validação, cabeçalhos, 25 linhas > página, mesma ordem que o relatório paginado, filtros, WhatsApp só na exportação, isolamento, limite injetado (422 e fronteira), vazio, Resumo = `summary` do relatório. |
| E2E | não (sem pendência nova) | Exportação não está na lista de fluxos críticos; infra inexistente (REL-01). Runtime obrigatório no QA: download real em navegador headless, arquivo conferido e aberto no LibreOffice headless, API em **Bun**, avisos de erro, rota sem cookie, e `Location` relativo no standalone com `HOSTNAME=0.0.0.0`. |
| Regressão (BUG-NNN) | n.a. | Não é bug. |

Testes derivam do `spec.md`. Testes existentes não têm asserts alterados (só fakes do port, se necessário).

## Migração de Banco

n.a.

## Riscos

| Risco | Probabilidade | Mitigação |
|-------|---------------|-----------|
| `write-excel-file/node` não rodar sob Bun | baixa (já executado na revisão) | Spike no início (D2) + plano B `exceljs` pré-aprovado atrás da mesma interface |
| Data deslocada um dia na planilha | média | D6 + teste de leitura com 23:30/00:10 locais + conferência visual no runtime |
| Build standalone do Next não incluir os Route Handlers ou o cookie não chegar neles | baixa | Verificação de runtime no build de produção (primeiro Route Handler do projeto) |
| Redirecionamento para `https://0.0.0.0:3000/...` em produção (URL absoluta derivada da requisição no standalone) | alta se usar `NextResponse.redirect` | `Location` relativo com `Response` 303 (D11) + assert unitário + runtime standalone com `HOSTNAME=0.0.0.0` e `Host` diferente |
| Aviso de indisponibilidade invisível quando a API inteira está fora (a tela de destino também depende da API) | certa, por desenho | Comportamento especificado (RF-18): nesse caso vale a tela de erro existente; o aviso é verificado com falha só nos endpoints de exportação; nenhuma mudança no guard/páginas |
| Colunas estreitas mostrando `########` no Excel | média | Largura explícita por coluna + assert de `<cols>` no XML |
| Redirecionamento de erro salvo como arquivo | baixa | Sem atributo `download` (D14) + runtime |
| Dado pessoal em log | baixa | Nenhum log novo; revisão |
| Pico de memória com 10.000 linhas | baixa | `limit` no SQL + teste de carga simples no runtime (gerar com milhares de linhas e medir tempo/tamanho — registrar no `progress.md`) |
| Rota `/reports/x/export` colidir com `/reports/x` no Elysia | baixa | Teste HTTP das seis rotas no mesmo app |
| Dependência nova com vulnerabilidade/abandono | baixa | Lib só de escrita, entrada só de dados próprios (não lê arquivo de terceiros); ADR registra a escolha e o plano B |

## Definition of Done
- [ ] Critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos nos workspaces afetados
- [ ] `bun run test` (incluindo integração) verde
- [ ] Build da web ok
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`

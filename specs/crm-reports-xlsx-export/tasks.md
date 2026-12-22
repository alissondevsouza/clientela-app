---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: tasks
status: approved
created: 2026-12-22
updated: 2026-12-22
depends_on: [plan.md]
---

# Tasks: Exportação `.xlsx` dos relatórios

## Milestone 1: Contrato e gerador

- [x] **Task 1.1** — `packages/shared`: schemas de query de exportação dos três relatórios (mesmo construtor, sem paginação; `page`/`perPage` ignorados), `ReportKind`, `REPORT_EXPORT_MAX_ROWS`, `REPORT_EXPORT_TOO_LARGE_CODE`, `reportExportFilename(kind, period)`; exportar no `index.ts`. Testes unitários (RF-02, RF-04).
  - Arquivos: `packages/shared/src/reports.ts`, `reports.test.ts`, `index.ts`
  - Dependências: nenhuma
  - Paralelizável: sim (com 1.2)
  - Verificação: `bun run test packages/shared/src/reports.test.ts` verde; `bun run typecheck`
  - Implementado por: clientela-implementer #1 (2026-12-22)
- [x] **Task 1.2** — API: confirmação da biblioteca sob Bun com a versão instalada (D2; script descartável fora do repo; se falhar, plano B `exceljs` e registrar), adicionar dependências (`bun add` no workspace `@clientela/api`) e implementar o gerador puro `reports-xlsx.ts` (D3–D6) com testes unitários que leem o arquivo de volta e inspecionam o XML interno — formatos, negrito, larguras de coluna, ausência de fórmula, caracteres inválidos removidos — (RF-07..RF-13 no nível do gerador). O gerador define seus próprios tipos de entrada, estruturalmente compatíveis com as linhas/`summary` de `@clientela/shared` (+ `whatsapp` em clientes).
  - Arquivos: `apps/api/package.json` (dep `write-excel-file`; devDeps `read-excel-file`, `fflate`), `bun.lock`, `apps/api/src/modules/reports/reports-xlsx.ts`, `reports-xlsx.test.ts`
  - Dependências: nenhuma
  - Paralelizável: sim (com 1.1)
  - Verificação: `bun run test apps/api/src/modules/reports/reports-xlsx.test.ts` verde; resultado do spike sob Bun relatado; lint + typecheck
  - Implementado por: clientela-implementer #2 (2026-12-22)

## Milestone 2: API — rotas de exportação

- [x] **Task 2.1** — Service e dados: `exportMaxRows` + três métodos de exportação (período, limite, nome do arquivo, chamada ao gerador), `reports.errors.ts` com `ReportExportTooLargeError` + mapeamento no error-handler (422, código próprio), repository `getClientsExport` (consulta de clientes com WhatsApp, sem alterar `getClientsReport`). Testes: unidade do service com repository fake (fronteira do limite, período default com relógio fixo, nome do arquivo) e do error-handler. Atualizar fakes do port em testes existentes só se o typecheck exigir (sem mudar asserts).
  - Arquivos: `apps/api/src/modules/reports/reports.{service,repository,errors}.ts`, `reports.service.test.ts`, `apps/api/src/plugins/error-handler.ts` (+test), testes com fake do port
  - Dependências: Task 1.1, Task 1.2
  - Paralelizável: sim (com 3.1)
  - Verificação: `bun run test apps/api/src/modules/reports apps/api/src/plugins` verde; lint + typecheck
  - Implementado por: clientela-implementer #4 (2026-12-22)
- [x] **Task 2.2** — Três rotas binárias em `reports.routes.ts` (cabeçalhos do RF-03) e integração HTTP `reports-export.integration.test.ts` com Postgres real (RF-01..RF-14: 401, validação, cabeçalhos, 25 linhas > página na mesma ordem do relatório paginado, filtros, WhatsApp só na exportação, isolamento, limite injetado — 422 e fronteira —, vazio, Resumo = `summary`, as seis rotas `/reports/*` coexistindo).
  - Arquivos: `apps/api/src/modules/reports/reports.routes.ts`, `reports-export.integration.test.ts`
  - Dependências: Task 2.1
  - Paralelizável: sim (com 3.1/3.2)
  - Verificação: `bun run test apps/api` verde; lint + typecheck
  - Implementado por: clientela-implementer #4 (2026-12-22)

## Milestone 3: Web — botão e rota de download

- [x] **Task 3.1** — Lógica e Route Handlers: `apps/web/src/lib/reports-export.ts` (+testes) com `reportExportHref`, `handleReportExport(kind, request, deps)` (I/O injetado; conversão de `URLSearchParams` preservando repetidos; saneamento; chamada à API com token; repasse restrito de cabeçalhos; mapa de falhas ⇒ destino **relativo**) e `reportExportNotice`; os três `export/route.ts` (cada um declara seu `GET`; redirect por `Response` 303 com `Location` relativo — nunca `NextResponse.redirect`). Testes unitários de RF-17..RF-19.
  - Arquivos: `apps/web/src/lib/reports-export.ts` (+test), `apps/web/src/app/(crm)/crm/reports/{products,clients,sales}/export/route.ts`
  - Dependências: Task 1.1
  - Paralelizável: sim (com 2.1/2.2)
  - Verificação: `bun run test apps/web/src/lib` verde; lint + typecheck
  - Implementado por: clientela-implementer #3 (2026-12-22)
- [x] **Task 3.2** — UI: botão "Exportar planilha" (só no estado de conteúdo) e aviso `role="alert"` em `report-screen.tsx` (e páginas, se preciso repassar `searchParams`); helper/teste de que os links da tela não propagam `exportError`.
  - Arquivos: `apps/web/src/components/reports/report-screen.tsx`, páginas dos relatórios, `apps/web/src/lib/reports-export.ts` (+test) se faltar helper
  - Dependências: Task 3.1
  - Paralelizável: não
  - Verificação: `bun run test apps/web` verde; lint + typecheck; `bun run --filter @clientela/web build` verde
  - Implementado por: clientela-implementer #3 (2026-12-22)
- [x] **Task 3.3** — Verificação de runtime (build de produção **standalone** da web + API **em Bun** + banco local descartável semeado): baixar os três arquivos pelo botão em navegador headless (nome do RF-04); ler cada arquivo (abas, colunas, 25+ linhas além da página, valores iguais aos da tela/Resumo, dia das datas, WhatsApp texto, nome `=1+1` literal) e **abrir/converter com o LibreOffice headless** (`/usr/bin/soffice`) conferindo `R$`, `%`, `dd/mm/aaaa` e negrito; filtros/ordenação refletidos; aviso de limite (API com limite baixo por composição de teste, ou semeando acima do limite); aviso de indisponibilidade com a API no ar e só `/reports/*/export` falhando (proxy/stub de teste na frente da API); API totalmente fora do ar ⇒ tela de erro da aplicação com "Tentar novamente", sem JSON cru; rota de download sem cookie e com token inválido ⇒ `/login`; servidor standalone com `HOSTNAME=0.0.0.0` e requisição com `Host` diferente ⇒ `Location` relativo em todos os redirecionamentos; botão ausente no estado vazio; 375px (botão ≥ 44px, sem rolagem horizontal); exportação com alguns milhares de linhas (tempo e tamanho anotados). Corrigir o que falhar.
  - Arquivos: os das tasks anteriores, se houver correção
  - Dependências: Task 2.2, Task 3.2
  - Paralelizável: não
  - Verificação: roteiro executado e resultado anotado no `progress.md`
  - Implementado por: clientela-implementer #5 (2026-12-22)

## Ordem de Execução

M1 (1.1 ∥ 1.2) → (2.1 → 2.2) ∥ (3.1 → 3.2) → 3.3. Ao fim de cada milestone: `bun run lint && bun run typecheck && bun run test`.

## Definition of Done (agregado)
- [ ] Todos os critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos nos módulos afetados
- [ ] `bun run test` (incluindo integração) verde
- [ ] Build dos módulos afetados ok
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`

---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: handoff
status: completed
updated: 2026-12-22
---

# Progress: Exportação `.xlsx` dos relatórios

**Status:** completed
**Current Phase:** handoff
**Current Task:** —

## Decisions Log

| Data | Fase | Decisão | Justificativa |
|------|------|---------|---------------|
| 2026-12-22 | intake | Trabalho na mesma branch `feature/crm-reports` (sem branch nova) | Decisão do humano na conversa |
| 2026-12-22 | intake | Formato `.xlsx`; exportação de clientes inclui WhatsApp | Decisões do humano já registradas no MKT-05 |
| 2026-12-22 | spec | "Escolher período e o que exportar" = filtros da tela + um botão por relatório; sem diálogo próprio nem escolha de colunas | Menor superfície que atende ao pedido; reutiliza o contrato de filtros (ADR-0031) |
| 2026-12-22 | spec | Limite de 10.000 linhas com erro 422 explícito (nunca truncar em silêncio) | Proteção de memória sem resultado enganoso |
| 2026-12-22 | spec | Duas abas: dados em tabela pura + "Resumo" com filtros e totais | Planilha pronta para filtro/tabela dinâmica e ainda assim autoexplicativa |
| 2026-12-22 | spec | Biblioteca `write-excel-file` (plano B pré-aprovado: `exceljs`), com spike sob Bun antes de construir | plan.md D1/D2 e avaliação no research.md |
| 2026-12-22 | spec | Dinheiro como número decimal em reais na planilha (apresentação); datas como dia local | plan.md D5/D6 |
| 2026-12-22 | spec | WhatsApp só no caminho de exportação (`getClientsExport`); contrato JSON de clientes intacto | Minimização (ADR-0031 item 5) |
| 2026-12-22 | spec | Download via três Route Handlers estáticos na web; falhas viram redirecionamento com aviso por parâmetro fechado | plan.md D11–D14; navegador não fala com a API |
| 2026-12-22 | spec | E2E dispensado (não é fluxo crítico listado); runtime obrigatório com API em Bun | spec-format.md |
| 2026-12-22 | spec r1 | Redirecionamentos da rota de download com `Location` relativo (`Response` 303); proibido `NextResponse.redirect`/URL absoluta derivada da requisição | Revisor (CRÍTICO): no standalone com `HOSTNAME=0.0.0.0` o destino viraria `https://0.0.0.0:3000/...` em produção |
| 2026-12-22 | spec r1 | Formatos e negrito verificados pelo XML interno + LibreOffice headless obrigatório no runtime | Revisor: `read-excel-file` não expõe formato/estilo |
| 2026-12-22 | spec r1 | Nulos (ticket médio, margem) ⇒ célula vazia; "sem cliente vinculada" em duas linhas no Resumo; parâmetro repetido tratado como na tela; falha ao ler o corpo ⇒ aviso de indisponibilidade; controles inválidos em XML removidos; Tasks 2.1/3.1 divididas | Demais achados do revisor aceitos |
| 2026-12-22 | spec r2 | RF-18 separa "só a exportação falhou" (aviso na tela) de "API inteira fora" (tela de erro existente); sem mexer no guard nem nas páginas | Revisor: com a API fora, a tela de destino também não carrega — o aviso seria inverificável |
| 2026-12-22 | spec r2 | Largura explícita por coluna (assert de `<cols>`); `fflate` como devDependency para inspecionar o XML; conteúdo tipado `Uint8Array<ArrayBuffer>`; gerador com tipos próprios; remoção de tudo fora de `Char` do XML 1.0 | Demais achados do revisor aceitos |
| 2026-12-22 | spec r3 | Rótulos "(todo o período)" nas linhas de vendas sem cliente; `rowCount` removido do retorno; gerador neutraliza `_xHHHH_`; aviso persistente na URL e env inválida declarados como limitações | Sugestões do revisor (spec APROVADA) |
| 2026-12-22 | implement | Campos de filtro e validação de período extraídos do construtor de schema (internos) e compartilhados entre relatório e exportação | Task 1.1 — regras e mensagens não podem divergir |
| 2026-12-22 | implement | `write-excel-file` 4.1.21 confirmado sob Bun 1.3.14 (10.000 linhas em 251 ms, 428 KB); plano B não usado. devDeps: `read-excel-file` 9.3.32, `fflate` 0.8.4 | Task 1.2 |
| 2026-12-22 | implement | Desvio do D4: o gerador **não** prefixa `_x005F_` — a biblioteca já neutraliza `_xHHHH_`; a biblioteca também remove U+FFFD, DEL e controles C1 (além do conjunto do RF-12) | Task 1.2 — evitar escape duplo; caracteres não esperados em nomes reais |
| 2026-12-22 | implement | Ordenação no Resumo como "Quantidade (decrescente)"; texto vazio vira célula vazia | Task 1.2 |
| 2026-12-22 | implement | Consulta de clientes com `includeWhatsapp`: no relatório JSON a coluna é a constante `''` (não lê a tabela) e é removida; só a exportação lê o WhatsApp | Tasks 2.1/2.2 — minimização |
| 2026-12-22 | implement | Cada exportação chama `clock()` uma vez (período default e "Gerado em" no mesmo instante); mensagem do 422 montada no próprio erro | Tasks 2.1/2.2 |
| 2026-12-22 | implement | Web: 200 da API com `Content-Type` diferente de `.xlsx` vira aviso `unavailable`; `reportExportResponse` monta download/303 num só lugar; dinamicidade das rotas por `cookies()` | Tasks 3.1/3.2 — não entregar HTML de proxy como planilha |

## Milestones

- [x] Milestone 1: Contrato e gerador
- [x] Milestone 2: API — rotas de exportação
- [x] Milestone 3: Web — botão e rota de download

## Session Log

| Data | Sessão | Fase | O que foi feito | Notas |
|------|--------|------|-----------------|-------|
| 2026-12-22 | 1 | intake/spec | Análise, consulta de docs das bibliotecas, spec/research/plan/tasks escritos, roadmap atualizado | — |
| 2026-12-22 | 1 | spec (rodada 1) | Spec-verifier neutro: REPROVADO — 1 CRÍTICO (redirect absoluto no standalone), 3 ALERTAs não bloqueantes, 4 SUGESTÕES; todos incorporados. O revisor confirmou `write-excel-file` 4.1.21 sob Bun 1.3.14 | — |
| 2026-12-22 | 1 | spec (rodada 2) | Novo spec-verifier: REPROVADO — 1 ALERTA bloqueante (aviso de indisponibilidade inverificável), 1 não bloqueante (largura de coluna), 4 SUGESTÕES; todos incorporados. Confirmou `Response` 303 com `Location` relativo no standalone | — |
| 2026-12-22 | 1 | spec (rodada 3) | Novo spec-verifier: **APROVADO**, só 6 SUGESTÕES (incorporadas). Lib reconfirmada sob Bun e Node, leitura de volta e LibreOffice | — |
| 2026-12-22 | 1 | implement | Tasks 1.1–3.3 implementadas por 5 implementers; checkpoint: lint/typecheck limpos, 2420 testes verdes, build da web ok | Runtime (Task 3.3; web standalone `HOSTNAME=0.0.0.0`, API sob Bun, Postgres descartável, Chrome headless, LibreOffice): os 11 itens do roteiro passaram sem correção. Arquivos comparados célula a célula com a tela (36/32/37 linhas); `Location` relativo com `Host` diferente; limite real (14.000 ⇒ 422) e injetado; volume: 4.000 vendas ≈ 0,14 s/171 KB, 10.000 ≈ 0,29 s/423 KB. Não verificado: Excel real, Google Planilhas, celular; recuperação por "Tentar novamente" com a API fora |
| 2026-12-22 | 1 | qa (rodada 1) | Implement-verifier neutro: **APROVADO** — 2420 testes, lint/typecheck/build ok, runtime independente (6 arquivos baixados e comparados com a tela; limite 10.000/10.001; falhas; `Location` relativo; logs limpos). 0 CRÍTICO, 0 ALERTA, 5 SUGESTÕES registradas em known-issues (não aplicadas para não invalidar a aprovação) | Não verificado: Excel real, Google Planilhas, celular, imagens Docker, recuperação por "Tentar novamente" |
| 2026-12-22 | 1 | graduate/handoff | ADR-0032, known-issues (5 sugestões + destinos reais não testados), 2 lessons, `03-features.md`, roadmap `[R]` | E2E: sem pendência nova (REL-01) |

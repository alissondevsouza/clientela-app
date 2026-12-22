---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: handoff
status: completed
updated: 2026-12-22
---

# Progress: Área de Relatórios do CRM

**Status:** completed
**Current Phase:** handoff
**Current Task:** —

## Decisions Log

| Data | Fase | Decisão | Justificativa |
|------|------|---------|---------------|
| 2026-12-22 | intake | Área nova de relatórios (não expandir a home); indicadores iniciais = Produtos, Clientes, Vendas | Decisão do humano na conversa; a home segue como central do dia (ADR-0026) |
| 2026-12-22 | intake | MKT-02 dividido em duas entregas: relatórios com filtros (esta) e exportação `.xlsx` (MKT-05) | Tamanho L; a exportação exige lib nova + ADR e reutiliza o contrato de filtros |
| 2026-12-22 | intake | Exportação será `.xlsx` (não `.xlsm`) e a de clientes pode incluir WhatsApp | Decisão do humano; vale para o MKT-05 |
| 2026-12-22 | spec | Filtro por categoria de produto fica fora: `products` não tem coluna de categoria | Exigiria schema + cadastro; vira item próprio no roadmap (MKT-06) |
| 2026-12-22 | spec | Rotas em inglês `/crm/reports/*` com rótulo "Relatórios" | Convenção do código (`/crm/sales`, `/crm/products`) |
| 2026-12-22 | spec | Todos os relatórios usam o escopo Vendido (não canceladas, `sold_at` no período) | Mesmos números da home (ADR-0026); reconciliação testada (RF-27) |
| 2026-12-22 | spec | Período por dia `from`/`to`; API default = tudo, web default = mês corrente | plan.md D2/D3 |
| 2026-12-22 | spec | "Relatórios" só na navegação desktop; no mobile, acesso pela home | Barra inferior com 7 itens não comporta o 8º em 375px (plan.md D12) |
| 2026-12-22 | spec | Relatório de clientes não devolve WhatsApp; vendas sem cliente aparecem como `unlinked` no resumo | Minimização (LGPD) + reconciliação com a home |
| 2026-12-22 | spec | `soldScopeConditions` promovido a `db/derived-expressions.ts`; `toSafeInteger` promovido a `lib/` só para o módulo novo | plan.md D4/D5 — regra em um só lugar, sem 5ª cópia, sem refactor amplo |
| 2026-12-22 | spec | E2E dispensado (não é fluxo crítico listado); UI coberta por helpers puros + runtime | spec-format.md; lesson 2026-09-19 |
| 2026-12-22 | spec r1 | `to` ausente = max(hoje, `from`); sem erro 422 de período | Revisor: `from` futuro sem `to` gerava período invertido |
| 2026-12-22 | spec r1 | RF-27 restrito: `reports` não cria cópia do escopo Vendido; `series` do painel e `SOLD_SCOPE_STATUSES` de vendas ficam como known-issue | Revisor: mover só `soldScopeConditions` não unifica tudo; unificar o resto é refactor próprio |
| 2026-12-22 | spec r1 | Os 13 testes que chamam `createApp` entram na Task 2.1 (só composição) | Revisor: `AppDeps` obrigatório quebra o typecheck |
| 2026-12-22 | spec r1 | Resolução de período na URL em 4 passos; atalhos tabelados ("Últimos 12 meses" = janela móvel); precedência de marcação pela ordem | Revisor: ambiguidade |
| 2026-12-22 | spec r1 | Navegação desktop compacta abaixo de `lg`; link "Relatórios" da home fora do Suspense do Desempenho | Revisor: 8º item pode transbordar em 768–1024px; acesso mobile não pode depender do bloco |
| 2026-12-22 | spec r1 | Vazio decidido por `total`; página além do fim redireciona para a última | Revisor: `page=99` mostraria "nenhuma venda" falso |
| 2026-12-22 | spec r1 | Busca via `ilike()` com termo escapado, sem cláusula `ESCAPE`; busca sensível a acento declarada como restrição; colunas de texto começam em `asc` na web; Task 3.4 de runtime | Sugestões do revisor aceitas |
| 2026-12-22 | spec r2 | Texto de vazio próprio por relatório; em Clientes a nota de vendas sem cliente aparece também no vazio | Revisor: período só com vendas sem cliente diria "nenhuma venda", o que é falso |
| 2026-12-22 | spec r2 | "Sem JavaScript" reescrito como "links e formulário GET nativos, sem `use client`", verificado por HTML/URL | Revisor: `loading.tsx` (streaming) depende de script para revelar o conteúdo |
| 2026-12-22 | spec r2 | Busca de produto por `HAVING bool_or` (só nomes do escopo do período); `lastSoldAt` convertido explicitamente para ISO; link "Relatórios" só no `page.tsx`; Task 2.1 dividida em 2.1/2.2/2.3 | Sugestões do revisor aceitas |
| 2026-12-22 | spec r2 | Ordenação por nome segue a collation do banco e borda de DST pré-2019 herdada: declaradas como restrições | Limitações pré-existentes; corrigir é escopo próprio |
| 2026-12-22 | spec r3 | Exceção explícita: `error.tsx` é Client Component (exigência do Next) | Revisor: proibição total de `use client` contradizia o `error.tsx` obrigatório |
| 2026-12-22 | spec r3 | Ticket médio por `floor` (igual à home) e cadeia de desempate igual à do top 5; ambos entram na reconciliação RF-27 | Revisor: evitar diferença de 1 centavo e ordem diferente ao clicar em "Ver tudo" |
| 2026-12-22 | spec | Spec aprovada pelo humano após o teto de 3 rodadas (opção "Aprovar e implementar"), com as correções da rodada 3 já aplicadas | Escalonamento obrigatório do `spec-format.md`; decisão do humano na conversa |
| 2026-12-22 | implement | Datas mal formadas abortam a validação (`abort: true`) para não acumular mensagem de faixa; `sort` default via `.prefault` | Task 1.1 — mensagens pt-BR limpas |
| 2026-12-22 | implement | Tipo de bounds compartilhado chama-se `PeriodBounds` em `db/derived-expressions.ts`; `DashboardPeriodBounds` permanece (estruturalmente igual) | Task 1.2 — sem quebrar imports do painel |
| 2026-12-22 | implement | `products.repository.ts` já tinha `escapeLikeTerm` (o plano dizia que nenhum repository escapava); o módulo novo usa `lib/like-pattern.ts` e a duplicação vai para known-issues | Task 1.2 — não cruzar fronteira de módulo; correção do registro |
| 2026-12-22 | implement | `total` da resposta é derivado no service a partir do `summary` (`productsCount`/`clientsCount`/`salesCount`) | Task 2.1 — uma só fonte para a contagem |
| 2026-12-22 | implement | Busca de Clientes e Vendas no `WHERE` (nome único por grupo/venda); em Produtos no `HAVING bool_or` | Tasks 2.2/2.3 |
| 2026-12-22 | implement | Ordenação por margem usa o valor arredondado em bps; venda de cliente excluída conta em `unlinked`; venda sem itens ⇒ `itemsQty 0`, lucro 0 | Tasks 2.2/2.3 |
| 2026-12-22 | implement | `error.tsx` dos relatórios usam `unstable_retry()` em vez de `reset()` (desvio do D13) | Task 3.2 — `reset()` não rebusca dados de Server Component; "Tentar novamente" precisa recarregar o relatório |
| 2026-12-22 | implement | `report-screen.tsx` concentra estado vazio/redirect/montagem; link de volta "← Relatórios" em cada relatório; sem `order` na URL a web usa `desc` | Tasks 3.1/3.2 |
| 2026-12-22 | implement | Navegação desktop sem ícones em toda largura; saudação do cabeçalho oculta entre `md` e `lg` | Task 3.4 — medição: com 8 itens a saudação ficava com 10–26px de 132px necessários (D12 previa o ajuste) |
| 2026-12-22 | implement | Atalhos, cabeçalhos ordenáveis, paginação e links do estado vazio dos relatórios usam `<a href>` em vez de `next/link` | Task 3.4 — com `next/link`, 5–15 de 96 cliques que só mudavam a query string não navegavam (Next 16.2.10; causa raiz não isolada). Efeito: cada filtro recarrega a página inteira |
| 2026-12-22 | qa r1 | `fetchSession` distingue `unauthenticated` (401 ⇒ `/login`) de `unavailable` (rede/5xx/fora do contrato ⇒ `SessionUnavailableError` no layout do CRM, capturado pelo novo `app/error.tsx` com retry) | QA: com `<a href>`, API fora do ar levava a `/login` com sessão válida, violando RF-37. Indisponibilidade nunca concede acesso: o shell não é montado e cada endpoint de dados valida o token |
| 2026-12-22 | qa r1 | Busca dos relatórios rejeita caracteres de controle (422 pt-BR); margem que exibe zero não leva sinal nem destaque | Sugestões do QA aceitas (`search=%00` dava 500; `-0,0%` em vermelho) |

## Milestones

- [x] Milestone 1: Contrato compartilhado e utilitários da API
- [x] Milestone 2: API — módulo `reports`
- [x] Milestone 3: Web — área `/crm/reports`

## Session Log

| Data | Sessão | Fase | O que foi feito | Notas |
|------|--------|------|-----------------|-------|
| 2026-12-22 | 1 | intake/spec | Branch `feature/crm-reports`, análise do código, spec/research/plan/tasks escritos, roadmap atualizado | — |
| 2026-12-22 | 1 | spec (rodada 1) | Spec-verifier neutro: REPROVADO sem CRÍTICO, 7 ALERTAs e 7 SUGESTÕES; todos incorporados | Ver Decisions Log |
| 2026-12-22 | 1 | spec (rodada 2) | Novo spec-verifier: REPROVADO sem CRÍTICO, 2 ALERTAs bloqueantes + 1 não bloqueante + 7 SUGESTÕES; todos incorporados | — |
| 2026-12-22 | 1 | spec (rodada 3) | Novo spec-verifier: REPROVADO por 1 ALERTA bloqueante (contradição `use client` × `error.tsx`) + 2 não bloqueantes + 3 SUGESTÕES; todos incorporados nos artefatos. `MAX_SPEC_ROUNDS = 3` atingido ⇒ escalado ao humano, sem forçar aprovação | Implementação não iniciada |
| 2026-12-22 | 1 | implement | Tasks 1.1–3.4 implementadas por 8 implementers distintos; checkpoint: lint/typecheck limpos, 2201 testes verdes, build da web ok | Runtime (Task 3.4): build de produção + Chrome headless em 375/768/1024/1440px; roteiro completo verificado após 2 correções. Não verificado: outros navegadores/aparelho real, leitor de tela, contraste AA, skeleton visual |
| 2026-12-22 | 1 | qa (rodada 1) | Implement-verifier neutro: REPROVADO — 1 ALERTA bloqueante (API fora ⇒ `/login`), 1 não bloqueante (known-issue do RF-27), 2 SUGESTÕES. `clientela-fixer` corrigiu os três de código; orquestrador registrou o known-issue. Suíte após o fix: 2236 testes verdes, lint/typecheck/build ok | Ressalva do fixer para a rodada 2: se só `/auth/me` falhar, o payload RSC ainda carrega dado da página (endpoints de dados validam o token) |
| 2026-12-22 | 1 | graduate (parcial) | ADR-0031, known-issues (escopo Vendido em 3 lugares, escape de LIKE duplicado, `next/link`, alvos de toque, atualizações de DST e `toSafeInteger`), BUG-006 (senha na URL do login), `03-features.md` | Feito durante o QA para o RF-27 ficar verificável |
| 2026-12-22 | 1 | qa (rodada 2) | Novo implement-verifier neutro: APROVADO — 2236 testes, lint/typecheck/build ok, runtime verificado. 1 ALERTA não bloqueante (registrar a regra do guard em ADR) e 1 SUGESTÃO (layout não protege payload) — ambos resolvidos na graduação | Não verificado: outros navegadores, aparelho real, leitor de tela, teclado, skeleton visual, contraste completo |
| 2026-12-22 | 1 | graduate/handoff | ADR-0031 (com item 8 do guard; ADR-0012 marcado como emendado), known-issues, 3 lessons, BUG-006, `03-features.md`, roadmap `[R]` + MKT-05/MKT-06 | E2E: sem pendência nova (infra inexistente — REL-01) |

---
feature: public-catalog-cart
module: web (landing pública)
phase: handoff
status: completed
updated: 2026-12-03
---

# Progress: Catálogo público com carrinho (LP-15)

**Status:** completed
**Current Phase:** handoff
**Current Task:** —

## Decisions Log

| Data | Fase | Decisão | Justificativa |
|------|------|---------|---------------|
| 2026-12-03 | spec | Rota `/catalogo`, size M, slug `public-catalog-cart`, item LP-15 | Pedido do humano; vários arquivos em um app, sem contrato/migração |
| 2026-12-03 | spec | Conteúdo estático em `content/` (não vem do CRM) | Referência é estática e sazonal; CRM-08 ainda pendente; fora de escopo declarado |
| 2026-12-03 | spec | Número do WhatsApp vem de `WHATSAPP_PHONE` (não o fixo da referência) | Fonte única já validada no boot; evita divergência |
| 2026-12-03 | spec | Layout traduzido para Tailwind com tokens `catalog-*` (sem CSS avulso) | `web.md` exige utility-first |
| 2026-12-03 | spec | Mensagem do pedido com negrito do WhatsApp, itens numerados, "cada" só com quantidade > 1 | Humano pediu mensagem formatada com cada item |
| 2026-12-03 | spec | E2E permanente fica como pendência; QA usa Playwright avulso | Infra E2E não existe (REL-01) |
| 2026-12-03 | spec | Rodada 1 da revisão neutra: REPROVADO. Corrigido: RF-12 (opções inválidas, clamp 99, duplicatas), RF-19 (título absoluto + OG próprio com capa), novo RF-20 (seletor de cores), RF-15 (toast dentro do popup), RF-16 (label do select), novo RF-21 (ajustes de layout), RF-17 (aviso de limite), tasks 2.2–2.4 e 3.1 | Achados do clientela-spec-verifier |
| 2026-12-03 | spec | Dialog do Base UI direto, sem wrapper shadcn | Visual próprio da referência; exceção consciente a web.md |
| 2026-12-03 | spec | `select` mantém a primeira opção pré-selecionada; validade de preços não bloqueia pedidos | Fiel à referência; levado ao humano como sugestão no handoff |
| 2026-12-03 | spec | Rodada 2 da revisão neutra: REPROVADO. Corrigido: critério RF-03 de igualdade de conteúdo × referência via Playwright; fundo do body por `body:has([data-catalog-root])`; pesos de fonte/preflight; storage indisponível → memória; toast em região única no nível da página; `preload` no lugar de `priority`; imports relativos; tasks 1.2–1.6 e 2.1–2.5 atômicas; Task 3.1 cobre todo critério sem teste de unidade | Achados do clientela-spec-verifier (rodada 2) |
| 2026-12-03 | spec | **Exceção de contraste AA**: paleta da referência mantida sem ajuste | Humano pediu "exatamente o mesmo layout"; pares abaixo do AA listados no spec (Restrições) e levados ao handoff para decisão |
| 2026-12-03 | spec | Enviar o pedido não esvazia o carrinho | Igual à referência; a cliente pode voltar e ajustar |
| 2026-12-03 | spec | Rodada 3 da revisão neutra: **APROVADO**. Alertas incorporados: fonte/cor dos sheets (portal fora do wrapper) + critério visual dos sheets; exceção RF-03 × RF-21c; lista de contraste completa; `line-height` do preflight | Achados não bloqueantes do clientela-spec-verifier (rodada 3) |
| 2026-12-03 | implement | `biome.json` passa a ignorar `pagina-catalogo-referencia/` | HTML avulso de referência (não é código do app) quebrava `bun run lint`; remover a linha quando a pasta sair do repo |
| 2026-12-03 | implement | M1: ids de filtro/categoria em inglês; linha do pedido usa `kitId` (JSON salvo usa `id`); `buildLineKey` = JSON de `[kitId, escolhas ordenadas]` | Legibilidade e chave sem colisão; rótulos idênticos à referência |
| 2026-12-03 | implement | M2: cores em `@theme` (variáveis em `:root`) e fontes em `@theme inline`; sombras por propriedade arbitrária; "Enviar pedido" vazio é `<button disabled>`; filtros em `fieldset` + `legend` oculta; `catalog-section.tsx` e `catalog-sheet.tsx` adicionados; `biome-ignore` justificado no título do sheet | Igualar estilo computado à referência e satisfazer o Biome sem perder semântica |
| 2026-12-03 | qa | Rodada 1 da QA neutra: REPROVADO (fotos de 4 kits cortadas; âncora sob a barra em 320px; 3 testes da mensagem com `toContain`; acabamento do brilho ausente no pedido). Corrigido pelo clientela-fixer: imagem do card em fluxo normal, `scroll-mt-[96px]`, testes com `toBe` na mensagem inteira, helper único `lib/catalog/option-texts.ts`, nota do `select` em `aria-describedby` | Achados do clientela-implement-verifier (rodada 1) |
| 2026-12-03 | qa | Caixa da foto do card mantém `aspect-[1.63]` como mínimo, com a imagem em fluxo normal | O fix removeu a proporção e 3 kits (foto 900×518) ficaram 13px mais baixos que a referência; a referência usa `aspect-ratio` + `height:100%` (foto alta cresce, foto larga é coberta) — ajuste do orquestrador, a ser revalidado pelo verifier novo |
| 2026-12-03 | qa | Rodada 2 da QA neutra (verifier novo): **APROVADO**, sem CRÍTICO/ALERTA. Sugestões não aplicadas: `addToCart` com atualização funcional (só afeta cliques programáticos na mesma tarefa JS), quantidade `1e300` no storage, sincronização entre abas | Fora do spec; registradas no handoff |
| 2026-12-03 | graduate | ADR-0029; known-issues (E2E do catálogo, contraste, exclusão no `biome.json`); lesson do port para Tailwind; `03-features.md` | Graduação da memória |
| 2026-12-03 | pós-handoff | RF-22/RF-23: removido "Copiar texto do pedido"; adicionar abre o pedido deslizando da esquerda; aviso "Adicionado ao pedido ✓" removido (ficava por cima do rodapé do sheet) | Pedido do humano no teste local; validado com Playwright em 375 e 1280px (sem nova rodada de QA neutra) |
| 2026-12-03 | pós-handoff | RF-24: botão "Continuar comprando" no sheet do pedido | Pedido do humano no teste local |
| 2026-12-03 | pós-handoff | Pasta `pagina-catalogo-referencia/` apagada a pedido do humano; exclusão removida do `biome.json` | As 52 imagens têm cópia idêntica em `apps/web/public/catalog/`; o HTML de referência não existe mais (os scripts de comparação da QA dependiam dele) |

## Milestones

- [x] Milestone 1: Conteúdo e lógica pura
- [x] Milestone 2: Página e componentes
- [x] Milestone 3: Validação de navegador (QA)

## Session Log

| Data | Sessão | Fase | O que foi feito | Notas |
|------|--------|------|-----------------|-------|
| 2026-12-03 | 1 | spec | Intake, análise da referência, spec/research/plan/tasks | — |
| 2026-12-03 | 1 | implement | M1 por clientela-implementer (M1); M2 por clientela-implementer (M2) — lint/typecheck/1940 testes/build verdes | Revisor de QA é agente distinto |
| 2026-12-03 | 1 | qa → handoff | QA rodada 1 reprovada, fixer, QA rodada 2 aprovada; memória graduada; handoff | Revisores sempre agentes novos e distintos do implementador |

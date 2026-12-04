---
feature: catalog-products-update
module: web (catálogo público)
phase: handoff
status: completed
updated: 2026-12-04
---

# Progress: Atualização dos produtos do catálogo público (LP-16)

**Status:** completed
**Current Phase:** handoff
**Current Task:** —

## Decisions Log

| Data | Fase | Decisão | Justificativa |
|------|------|---------|---------------|
| 2026-12-04 | spec | Slug `catalog-products-update`, size M, item LP-16, branch `feature/catalog-products-update` | Pedido do humano; vários arquivos em um app, sem contrato público nem migração |
| 2026-12-04 | spec | Preço "de" opcional; kit sem "de" mostra "Preço de Natal" | Igual à referência nova |
| 2026-12-04 | spec | "Você economiza" some quando a economia é zero | Referência mostraria "R$ 0,00" para pedido só com kits novos |
| 2026-12-04 | spec | Subtítulos do guia de cores passam a listar também os kits novos | Referência nova não atualizou o guia; cliente não saberia que a paleta vale para o kit novo |
| 2026-12-04 | spec | Carrinho, mensagem, storage, número do WhatsApp: sem mudança; botão "Copiar" e número fixo da referência não voltam | Pedido do humano ("mantendo o mesmo funcionamento") e decisões do LP-15 |
| 2026-12-04 | spec | Pasta `novo-catalogo/` não é apagada nem commitada; exclusão temporária no `biome.json` | Pasta é do humano; lint quebra com o HTML avulso |
| 2026-12-04 | spec | Revisão neutra rodada 1: APROVADO com 3 alertas. Ajustes: RF-06/RF-08 declarados como correções da referência (levar ao humano no handoff); critério para pedido vazio e para "de" > "por"; lint provado com a exclusão antes de revertê-la | Achados do clientela-spec-verifier |
| 2026-12-04 | spec | Sugestão de extrair função pura para o rótulo de preço/economia não adotada | Dois ramos triviais de JSX; a regra de economia já é coberta em `cartTotals` |
| 2026-12-04 | qa | Sugestão de travar nome/itens dos 23 kits antigos em teste permanente não adotada agora | Fora da spec; a QA comparou os 23 kits campo a campo com a `main` (0 diferenças) |
| 2026-12-04 | graduate | Sem ADR novo nem entrada em known-issues/lessons | Mudança de conteúdo dentro do ADR-0029; nenhuma dívida nova |

## Session Log

| Data | Fase | Evento |
|------|------|--------|
| 2026-12-04 | intake | Branch e pasta criadas; referência nova comparada com o publicado (8 fotos novas, 8 kits novos, 5 faixas de orçamento) |
| 2026-12-04 | spec | Revisão neutra (clientela-spec-verifier): APROVADO na rodada 1, com alertas incorporados |
| 2026-12-04 | implement | Tasks 1.1–1.5 pelo clientela-implementer: lint, typecheck e 1955 testes verdes |
| 2026-12-04 | qa | clientela-implement-verifier (rodada 1): APROVADO — 1955 testes, lint/typecheck/build, Playwright em 320/375/1280px contra o build de produção (147 checagens) |
| 2026-12-04 | handoff | Exclusão temporária do `biome.json` revertida; o commit do agente falhou na assinatura GPG (senha não estava em cache) — trabalho entregue no working tree com as mensagens prontas. Pendente do humano: commit, OK para RF-06 e RF-08, publicar a branch e PR |
| 2026-12-04 | handoff | Humano destravou o GPG; commit do código feito pelo agente (`2787735`) |

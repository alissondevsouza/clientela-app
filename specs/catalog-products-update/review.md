---
feature: catalog-products-update
module: web (catálogo público)
phase: review
status: done
round: 1
created: 2026-12-04
updated: 2026-12-04
depends_on: [spec.md, plan.md, validate.md]
---

# Review: catalog-products-update (rodada 1)

## Resumo

A mudança faz o que a spec pede e nada além disso. O catálogo passou para 31 kits, os 23 antigos estão idênticos à `main` e os 8 novos batem campo a campo com a referência. O preço "de" virou opcional e o card mostra "Preço de Natal". A linha de economia some quando é zero e o filtro ganhou 5 faixas. Lint, typecheck, testes (1955) e build passaram, e o Playwright contra o build de produção confirmou RF-04, 06, 07, 08, 09 e 10 em 320, 375 e 1280px. Não há achado CRÍTICO nem ALERTA, só 3 sugestões.

## Arquivos revisados

- `apps/web/src/content/gift-catalog.ts`: `originalPriceCents?`, 8 kits novos, 5 faixas, subtítulos do guia, `noDiscountLabel`
- `apps/web/src/lib/catalog/filters.ts`: faixa nova com `ENTRY_BUDGET_LIMIT_CENTS = 8_000`, `switch` continua exaustivo
- `apps/web/src/lib/catalog/cart.ts`: economia só soma quando o kit tem preço "de"
- `apps/web/src/components/catalog/kit-card.tsx`: ramo "Preço de Natal" com as mesmas classes do "economize" (iguais ao `.de b` da referência)
- `apps/web/src/components/catalog/cart-sheet.tsx`: "Você economiza" só com `savingsCents > 0`
- `gift-catalog.test.ts`, `filters.test.ts`, `cart.test.ts`
- 8 fotos novas em `apps/web/public/catalog/img/`, `biome.json` (só a exclusão temporária), `specs/ROADMAP.md` (LP-16 `[>]`)

## Checklist

### Correção e edge cases
- [x] Lógica correta contra os critérios de aceite (conferido em teste de unidade e no navegador)
- [x] Edge cases: preço "de" ausente (total soma, economia zero); pedido vazio; limites 8000/8001/10000/10001/15000/15001; combinação de filtros sem resultado; pedido salvo com ids antigos continua válido; ids novos não colidem com os antigos (31 únicos)
- [x] Tratamento de erro: n.a. (sem caminho de erro novo)

### Arquitetura (web.md)
- [x] Mudança dentro dos componentes cliente que já existiam; nenhum `"use client"` novo
- [x] Mobile-first: 320px e 375px sem overflow, chips quebram linha
- [x] Dinheiro em centavos inteiros (teste garante `Number.isInteger` e "de" > "por" quando existe)
- [x] Texto de UI ("Preço de Natal") mora em `content/`, não no componente
- [ ] Camadas routes/service/repository, Zod de fronteira, server actions: n.a. (conteúdo estático, ADR-0029)

### Banco (database.md)
- [ ] n.a. (não toca banco)

### Segurança e LGPD (security.md)
- [x] Sem segredo e sem PII novos; `WHATSAPP_PHONE` continua vindo da env (o número fixo da referência não voltou)
- [x] Botão "Copiar texto do pedido" da referência não foi reintroduzido

### Tipos e qualidade (core.md)
- [x] Sem `any`, sem `!`, sem `as` em código de produção (`as const` só em tabela de teste)
- [x] Constantes nomeadas (`GIFT_WRAP_ITEM`, `LIMITED_EDITION_TAG`, `ENTRY_BUDGET_LIMIT_CENTS`); named exports

### Testes (testing.md)
- [x] Cada critério de aceite tem teste executável ou verificação de runtime registrada (ver tabela abaixo)
- [x] Tabelas esperadas copiadas da spec, não do código
- [x] Nenhum teste pulado. Expectativas de mensagem, storage e carrinho intactas (`cart.test.ts` só ganhou casos). As mudanças em `filters.test.ts` e `gift-catalog.test.ts` vêm de mudança de requisito (ids e faixas novas, 31 kits, preço "de" opcional), não de afrouxamento
- [ ] Integração/E2E: n.a. / pendência herdada (REL-01)

### Escopo
- [x] Tasks 1.1 a 1.5 implementadas; 2.1 e 2.2 dependem desta QA (ainda não feitas, como esperado)
- [x] Nenhum arquivo fora do escopo modificado; nenhuma imagem existente mudou

## Cobertura dos critérios de aceite

| Critério | Como foi provado |
|---|---|
| RF-01 | Teste (31 ids únicos na ordem; 23 antigos com "por" e "de"); QA: comparação JSON completa com a `main`, 0 diferenças |
| RF-02 | Teste (nome, itens, preço, categorias, etiqueta, select, picks com `toBe`, sem "de" e sem nota); QA: comparação com o array `P`, 0 diferenças |
| RF-03 | Teste (toda imagem existe em `public/`, fotos novas 900x552); QA: `cmp` idêntico, `git status` sem outra imagem alterada |
| RF-04 | Playwright 375/1280 (e 320): textos, ausência de riscado, estilo igual, 8 cards "Preço de Natal" |
| RF-05 | Teste de unidade de `cartTotals` (misto e só kits sem "de") |
| RF-06 | Playwright: vazio, só Mini Encanto, com Mimo |
| RF-07 | Teste de unidade nos limites + dados reais de "Até 80" + rótulos; Playwright: 5 chips, filtro e combinação |
| RF-08 | Teste (tabela + derivação pelos `picks`); Playwright: texto na página |
| RF-09 | Testes de mensagem/storage intactos; Playwright: link `wa.me/{WHATSAPP_PHONE}`, mensagem exata, chave/formato do storage, sem botão "Copiar" |
| RF-10 | Teste de unidade (`addKit` com kit novo); Playwright: select na 1ª opção, aviso "Escolha:", opções na linha e na mensagem |
| Geral | Playwright: sem overflow em 320/375/1280, chips em 3 linhas em 320px; lint/typecheck/test/build verdes |

## Problemas Encontrados

| # | Severidade | Descrição | Arquivo | Como corrigir |
|---|-----------|-----------|---------|---------------|
| 1 | SUGESTÃO | O `progress.md` não registra a implementação: diz "Current Task: —" e o Session Log só tem o intake, embora as tasks 1.1 a 1.5 estejam marcadas como feitas. A regra `spec-format.md` pede que o `progress.md` espelhe o `tasks.md`. | `specs/catalog-products-update/progress.md:4,13,28-32` | Na task 2.1, registrar as sessões de implementação e de QA e atualizar fase e status. |
| 2 | SUGESTÃO | Depois que a exclusão `!novo-catalogo` sair do `biome.json` (task 2.2), o `bun run lint` local vai falhar enquanto a pasta `novo-catalogo/` existir no working tree, porque ela não está no `.gitignore`. Os arquivos versionados estão limpos, então isso não é regressão, mas pode parecer uma. | `biome.json:9` | Avisar no handoff que o lint local fica vermelho só por causa da pasta do humano, ou tirar a pasta do repositório antes de rodar o lint. |
| 3 | SUGESTÃO | Nenhum teste permanente trava nome, itens, categorias e opções dos 23 kits antigos, só id e preços. Hoje isso foi conferido à mão pela QA (0 diferenças), como a spec pede. Mas uma próxima atualização de conteúdo pode mudar um kit antigo sem querer, sem nenhum teste ficar vermelho. | `apps/web/src/content/gift-catalog.test.ts:100-106` | Opcional e fora desta spec: uma tabela esperada (não snapshot) com nome e itens dos kits antigos. |

## Veredito

**APROVADO.** Lint, typecheck, testes (1955/1955) e build estão verdes, todos os critérios de aceite foram atendidos e não há achado CRÍTICO.

Ponto para o handoff: RF-06 (economia some quando é zero) e RF-08 (subtítulos do guia citando os kits novos) são correções feitas em cima da referência e precisam ser mostradas ao humano.

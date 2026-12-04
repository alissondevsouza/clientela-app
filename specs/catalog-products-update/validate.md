---
feature: catalog-products-update
module: web (catálogo público)
phase: validate
status: done
round: 1
created: 2026-12-04
updated: 2026-12-04
depends_on: [tasks.md]
---

# Validate: catalog-products-update (rodada 1)

QA neutra sobre o working tree da branch `feature/catalog-products-update` contra `main` (nada commitado). Tudo abaixo foi executado de fato.

## Comandos Executados

| Ferramenta | Comando | Status | Observação |
|------------|---------|--------|------------|
| Lint | `bun run lint` (raiz) | OK | Exit 0, "No fixes applied", com a exclusão temporária `!novo-catalogo` no `biome.json`. Os 9 arquivos alterados também checados um a um com `bunx biome check <arquivos>`: exit 0 |
| Typecheck | `bun run typecheck` (raiz) | OK | shared, web e api: "Exited with code 0" |
| Testes | `bun run test` (raiz) | OK (1955 passed, 0 failed, 0 skipped) | 101 arquivos. Os 3 arquivos de teste alterados, isolados: 61 passed |
| Integração | n.a. | n.a. | Não toca API, schema nem banco (plan.md) |
| Build | `cd apps/web && WHATSAPP_PHONE=5511999999999 SITE_URL=http://localhost:3000 API_URL=http://localhost:3001 bun run build` | OK | Next 16.2.10, `/catalogo` estático, sem avisos. `API_URL` também é exigida pelo schema de env do web |
| Runtime | Playwright (script avulso fora do repo) contra o build standalone de produção em `127.0.0.1:3000`, larguras 320, 375 e 1280px | OK (147 checagens, 0 falhas) | Detalhes abaixo |
| Conteúdo | script Bun (fora do repo) comparando `GIFT_KITS` da `main` com o atual e com o array `P` da referência; `cmp` das fotos | OK | Detalhes abaixo |

## Saída Relevante

```
$ bun run lint
$ biome check .
Checked 525 files in 368ms. No fixes applied.        (exit 0)

$ bun run typecheck
@clientela/shared typecheck: Exited with code 0
@clientela/web typecheck: Exited with code 0
@clientela/api typecheck: Exited with code 0

$ bun run test
 Test Files  101 passed (101)
      Tests  1955 passed (1955)

$ bunx vitest run gift-catalog.test.ts filters.test.ts cart.test.ts
 Test Files  3 passed (3)
      Tests  61 passed (61)

$ bun run build   (apps/web)
✓ Compiled successfully
✓ Generating static pages using 7 workers (23/23)
├ ○ /catalogo                                        (exit 0)
```

A contagem de arquivos do Biome variou entre execuções (480, 434, 525) sem mudança no código. Por isso os arquivos alterados foram checados também de forma explícita (9 arquivos, exit 0).

### Conteúdo (RF-01, RF-02, RF-03)

```
old count 23 new count 31
tail ids equal order: true
old-kit field diffs: 0                          <- 23 kits antigos idênticos à main (JSON completo + chaves)
new-kit diffs: 0                                <- 8 novos = array P da referência (id, nome, foto, preço,
                                                   itens, categorias, etiqueta, select, picks por identidade)
corpo select options is FRAGRANCES const: true
GIFT_CATALOG_CONTENT unchanged except noDiscountLabel: true
guide sections unchanged except subtitle: true
export keys same: true
min price: 3990
```

- `cmp` das 8 fotos novas (`beijo`, `corpo`, `delin`, `maos`, `matte`, `minienc`, `minimag`, `miniolhar`) com `novo-catalogo/img/`: idênticas, todas 900x552.
- Todas as 31 fotos de `novo-catalogo/img/` e as 29 amostras de `novo-catalogo/sw/` são iguais byte a byte às de `apps/web/public/catalog/`.
- `git status --untracked-files=all apps/web/public` e `git diff main -- apps/web/public`: só as 8 fotos novas (não rastreadas); nenhuma imagem existente mudou.
- `biome.json`: a única mudança é `"!novo-catalogo"` em `files.includes`.

### Runtime (Playwright, build de produção)

Chromium headless (cache local do Playwright), `deviceScaleFactor` 1. Verificado em 320, 375 e 1280px:

- Geral: sem overflow horizontal (na carga, depois dos filtros, com o carrinho aberto); nenhum card sai da tela; cards da mesma linha com a mesma altura (1 coluna em 320/375, 3 em 1280); sem erro de console e sem requisição com falha.
- RF-07: 5 chips na ordem "Todos · Até R$ 80 · R$ 80 a R$ 100 · R$ 100 a R$ 150 · Acima de R$ 150"; quebram em 3 linhas em 320px e 2 em 375px, sem rolagem interna; "Até R$ 80" devolve exatamente os 10 kits esperados; "R$ 80 a R$ 100" devolve Carinho, Boca de Diva, Toque, Banho, Encanto; "Até R$ 80" + "Perfumaria" devolve Mini Encanto, Mini Magnético, Mini + Olhar; `aria-pressed` acompanha o chip ativo.
- RF-04: "Mini Encanto" mostra "R$ 42,90" e "Preço de Natal", sem `<s>` e sem "economize"; "Mimo de Natal" mostra "de R$ 49,90" riscado e "economize R$ 10,00". "Preço de Natal" aparece em exatamente 8 cards (os 8 novos) e o riscado em 23. Cor, peso, tamanho e tag do "Preço de Natal" iguais aos do "economize".
- Alinhamento: linha de preço do card sem "de" igual à do Mimo (pílula 43px, texto 12px à direita da pílula, centralizado na vertical, linha com 51px, botão a 17px do fundo do card).
- Fotos novas: as 8 carregam (`complete`, `naturalWidth > 0`, via `/_next/image`) e a proporção da caixa (1,625 a 1,632) bate com a da foto (1,630 a 1,633), ou seja, sem corte perceptível.
- RF-08: os 7 subtítulos do guia de cores aparecem como na tabela da spec.
- RF-09: selo "a partir de R$ 39,90"; sem botão "Copiar texto do pedido"; o carrinho abre sozinho ao adicionar; o link é `https://wa.me/5511999999999?text=...`; a mensagem decodificada é exatamente a esperada (cabeçalho, intro, itens numerados com opções, itens, total, rodapé); o `localStorage` usa a chave `clientela:gift-catalog:cart:v1` com o formato `{id, selections, quantity}`; o pedido volta após recarregar; um pedido salvo com ids antigos (`mimo` x2 + `tw`) é restaurado igual.
- RF-06: pedido vazio sem "Você economiza"; só "Mini Encanto" sem a linha (total R$ 42,90); com "Mimo de Natal" aparece "Você economiza R$ 10,00 nos kits" (total R$ 82,80).
- RF-10: "Corpo Perfumado" e "Mãos de Seda" vêm com a 1ª opção do select; "Boca Matte" sem cor mostra "Escolha: Cor do batom" e nada é adicionado; "Mãos de Seda" com "Satin Hands sem fragrância" mostra `Versão: Satin Hands sem fragrância` na linha e na mensagem; "Olhar Delineado" exige as duas cores, uma de cada vez, e a mensagem lista `Lápis de olhos: Matte Black` e `Lápis duo de sobrancelha: True Brown`.

Na primeira execução o script teve 32 falhas, todas defeitos do próprio script, não do app: (1) o `Intl.NumberFormat` usa espaço não separável em "R$ 42,90"; (2) o carrinho foi medido durante a animação de entrada; (3) o seletor do botão "Adicionar" pegou o botão de cor no card do Mimo; (4) o teste de pedido antigo gravou `kitId` em vez de `id`. Depois de corrigir o script: 147 checagens, 0 falhas.

### Limpeza

- Servidor encerrado pelo PID (porta 3000 livre); `apps/web/.next` apagado; `apps/web/next-env.d.ts` restaurado com `git show HEAD:...`.
- `git status` final: o mesmo diff original, mais `validate.md` e `review.md`.

## Pendências

- **Não verificado:** Safari/WebKit e Firefox, aparelhos reais e telas com densidade 2x/3x (só Chromium headless com densidade 1).
- **E2E permanente:** não existe (REL-01, `known-issues.md`); a verificação de runtime acima foi avulsa e não fica no repo.
- **Contraste** do texto dourado de 11px ("Preço de Natal"/"economize"): pendência herdada do LP-15, fora de escopo.
- **Antes do commit (tasks 2.1/2.2):** reverter a exclusão `!novo-catalogo` do `biome.json` (`git diff biome.json` vazio); atualizar `project-memory/03-features.md`, o roadmap (`[R]`) e o `progress.md`; não incluir `novo-catalogo/`.
- **`WHATSAPP_PHONE` de produção:** não conferido (o build de QA usou um número de teste).

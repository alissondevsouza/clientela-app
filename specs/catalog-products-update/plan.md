---
feature: catalog-products-update
module: web (catálogo público)
phase: plan
status: approved
created: 2026-12-04
updated: 2026-12-04
depends_on: [spec.md, research.md]
---

# Plan: Atualização dos produtos do catálogo público (LP-16)

## Decisões Técnicas

| Decisão | Justificativa |
|---------|---------------|
| `GiftKit.originalPriceCents` vira **opcional** (`originalPriceCents?: number`) | A referência nova tem kits sem preço "de"; ausência = "sem desconto anunciado". Evita valor sentinela (0 ou igual ao "por") |
| `cartTotals` soma economia só quando `originalPriceCents` existe | RF-05; sem `!` nem `as` |
| Card: ramo por `kit.originalPriceCents === undefined` → `<b>` "Preço de Natal" com as mesmas classes do "economize" | RF-04; igual ao HTML da referência (`.de b`) |
| Texto "Preço de Natal" mora em `GIFT_CATALOG_CONTENT.catalogSection.noDiscountLabel` | Conteúdo fica em `content/`, não em componente |
| Linha "Você economiza" renderizada só com `savingsCents > 0` | RF-06 (correção da referência) |
| `BudgetFilterId` = `"all" \| "up-to-80" \| "80-to-100" \| "100-to-150" \| "above-150"`; nova constante `ENTRY_BUDGET_LIMIT_CENTS = 8_000` em `filters.ts` | RF-07; `switch` exaustivo continua garantindo cobertura de tipos. O id `up-to-100` deixa de existir (não é persistido em lugar nenhum — estado só em memória) |
| Fotos novas: `kitImage(file, KIT_IMAGE_HEIGHT_WIDE)` (900×552) | Dimensões reais conferidas com `file` |
| Subtítulos do guia de cores escritos à mão em `COLOR_GUIDE_SECTIONS` e **travados por teste que os deriva** dos `picks` | RF-08; mantém o conteúdo legível e impede que fiquem desatualizados de novo |
| `biome.json`: exclusão temporária de `novo-catalogo` durante o trabalho. O lint é provado verde **com a exclusão** (ela só tira do escopo a pasta não versionada, então cobre tudo que vai no commit) e registrado no `validate.md`; a exclusão é revertida antes do commit | Lint quebra com o HTML avulso; a pasta não é commitada e o CI não a enxerga |
| Sem ADR novo | Mudança de conteúdo dentro do desenho do ADR-0029; nenhuma decisão durável nova |

## Arquivos a Criar/Modificar

### Criar
| Arquivo | Propósito |
|---------|-----------|
| `apps/web/public/catalog/img/{beijo,corpo,delin,maos,matte,minienc,minimag,miniolhar}.jpg` | Fotos dos 8 kits novos (cópia de `novo-catalogo/img/`) |

### Modificar
| Arquivo | Mudança |
|---------|---------|
| `apps/web/src/content/gift-catalog.ts` | `originalPriceCents` opcional; `BudgetFilterId` e `BUDGET_FILTERS` com 5 faixas; 8 kits novos no início de `GIFT_KITS`; subtítulos do guia; `noDiscountLabel` |
| `apps/web/src/content/gift-catalog.test.ts` | 31 kits, tabela de preços com "de" opcional, kits novos, 5 rótulos, subtítulos + derivação |
| `apps/web/src/lib/catalog/filters.ts` | Faixas novas |
| `apps/web/src/lib/catalog/filters.test.ts` | Ids novos, limites 8000/8001, dados reais |
| `apps/web/src/lib/catalog/cart.ts` | Economia com "de" opcional |
| `apps/web/src/lib/catalog/cart.test.ts` | Casos de kit sem preço "de" |
| `apps/web/src/components/catalog/kit-card.tsx` | Ramo "Preço de Natal" |
| `apps/web/src/components/catalog/cart-sheet.tsx` | "Você economiza" condicional |
| `project-memory/03-features.md`, `specs/ROADMAP.md` | Registro do LP-16 |

## Cobertura de Testes (decisão obrigatória)

| Nível | Obrigatório? | Justificativa |
|-------|--------------|---------------|
| Unidade | sim | Conteúdo (31 kits, filtros, guia), `filterKits` (limites), `cartTotals` (economia opcional) |
| Integração (Testcontainers) | não | Não toca API, schema nem banco |
| E2E | pendência (sem infra) | Fluxo do catálogo não está na lista de fluxos críticos e a infra E2E não existe (REL-01, `known-issues.md`). A QA valida com Playwright avulso contra o build de produção (RF-04, 06, 09, 10 e layout) |
| Regressão | n.a. | Não é BUG-NNN |

## Migração de Banco

n.a.

## Riscos

| Risco | Probabilidade | Mitigação |
|-------|---------------|-----------|
| Cliente com pedido salvo no navegador | baixa | Ids dos kits antigos não mudam; formato do storage não muda |
| 5 chips de orçamento estourarem a largura em telas estreitas | baixa | Os chips já quebram linha (`flex-wrap`); verificar em 320px |
| Subtítulo longo do guia ("Olhar Delineado · Mini + Olhar · Olhar Poderoso") quebrar o layout | baixa | Verificar em 320px |
| `biome.json` ir para o commit com a exclusão temporária | média | Task final reverte e `git diff biome.json` precisa sair vazio |

## Definition of Done

- [ ] Critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos
- [ ] `bun run test` verde
- [ ] Build do web ok
- [ ] Conformidade com `.claude/rules/*` e ADR-0029

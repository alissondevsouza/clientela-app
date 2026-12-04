---
feature: public-catalog-cart
module: web (landing pública)
phase: plan
status: approved
created: 2026-12-03
updated: 2026-12-03
depends_on: [spec.md, research.md]
---

# Plan: Catálogo público com carrinho (LP-15)

## Decisões Técnicas

| Decisão | Justificativa |
|---------|---------------|
| Rota em route group próprio: `app/(catalog)/layout.tsx` + `app/(catalog)/catalogo/page.tsx` | Isola fontes (Cardo/Poppins via `next/font/google`) e fundo do catálogo sem afetar landing/CRM; URL fica `/catalogo` |
| Conteúdo estático tipado em `content/gift-catalog.ts` (`as const`/`satisfies`), preços em centavos | Mesmo padrão do LP-05; SSG sem runtime; fonte única para grade, guia de cores e testes |
| Lógica em módulos puros `lib/catalog/*.ts` (cart, filters, order-message, cart-storage, phone-display) | Vitest só roda `*.test.ts` em node — regra testável fora de componente (testing.md) |
| Estado do pedido em `CartProvider` (client, `useReducer` + contexto) que envolve as seções server via `children` | Botão do cabeçalho, grade e sheet compartilham o pedido; seções estáticas continuam Server Components (web.md: client nas folhas) |
| Hidratação do `localStorage` em `useEffect` após montar (estado inicial vazio no servidor e no primeiro render) | Evita mismatch de hidratação em página SSG; gravação só depois de hidratar para não sobrescrever o salvo com `[]` |
| Chave de storage `clientela:gift-catalog:cart:v1` com payload `{ id, selections, quantity }[]` validado por Zod; opções revalidadas contra o catálogo atual, quantidade limitada a 99 e duplicatas somadas (regras no RF-12 do spec) | RF-12; não reaproveita a chave `natal-lais` da referência (formato diferente) |
| Linha do carrinho identificada por chave derivada de `kitId` + escolhas (`buildLineKey`) | RF-06: mesma combinação soma, diferente separa |
| Sheets com `Dialog` de `@base-ui/react` usado direto (sem wrapper shadcn) | Foco preso, `Esc`, trava de scroll e retorno de foco prontos (RF-13) sem lib nova; o visual é o da referência (sheet inferior/modal próprio), então o `dialog` do shadcn não agregaria — exceção consciente ao "preferir shadcn" de web.md |
| Seletor de cores guarda a cor marcada em estado local do sheet (`pending`), aplicada ao contexto só no "Confirmar"; fechar descarta | RF-20 |
| Toast próprio: estado (`message`) e timer (`useRef`, cancelado a cada aviso) no provider; **uma única** região `aria-live="polite"` (`CatalogToast`) montada sempre no nível da página, `position: fixed`, `z-[70]` — acima do backdrop/popup dos sheets (`z-50`) | RF-15: o Dialog modal do Base UI 1.6 exclui regiões `[aria-live]` do `aria-hidden` que aplica ao resto da página (`markOthers`), então a região continua anunciável com sheet aberto; ponto único de montagem evita o problema de `fixed` dentro de popup com `transform`. `@base-ui/react/toast` existe, mas um aviso de texto único com timer não justifica o gerenciador |
| Fundo da página: o `<body>` pertence ao layout raiz (`bg-background` branco) e não pode ser estilizado por layout aninhado → o wrapper do catálogo recebe `data-catalog-root` e `globals.css` ganha a regra `body:has([data-catalog-root]) { background-color: var(--color-catalog-blush) }` | RF-02 (cor do body igual à referência, inclusive no overscroll); única regra CSS avulsa, por limitação estrutural |
| Títulos com `font-bold` explícito e Cardo carregada nos pesos 400/700 (+ itálico 400); Poppins 400/500/600/700; `em` do hero em itálico | O preflight do Tailwind v4 zera `font-weight`/margens de `h1`–`h3`, listas e `button`; a referência depende dos padrões do navegador (títulos em negrito) — cada padrão usado pela referência precisa ser reposto por utilitário |
| `lib/catalog/*` e `content/gift-catalog.ts` importam só por **caminho relativo** (ex.: `../format`) | `vitest.config.ts` não resolve o alias `@/`; padrão dos módulos testados hoje |
| Leitura/gravação do storage dentro de `try/catch` em `cart-storage.ts` (`readStoredCart`/`writeStoredCart` recebem um getter do storage); falha → pedido só em memória | RF-09; é tratamento real (fallback definido), não `catch` que engole — sem log porque não há o que a cliente possa fazer |
| O `Dialog.Portal` do Base UI monta em `document.body`, fora do wrapper do catálogo → cada `Dialog.Popup` aplica explicitamente as classes de fonte (variáveis `--font-cardo`/`--font-poppins` definidas via classe no próprio popup) e a cor de texto do catálogo; as variáveis de fonte ficam num módulo compartilhado `components/catalog/fonts.ts` | Sem isso os sheets herdariam Geist e `text-foreground` do layout raiz |
| `line-height`: o preflight põe `1.5` no `html`; a referência usa `normal` → wrapper e popups com `leading-normal`, e cada elemento com o `line-height` explícito da referência onde ela define | Evita títulos ~11% mais altos |
| Estilo: Tailwind utility-first com tokens `--color-catalog-*` adicionados ao `@theme inline` de `globals.css` e valores arbitrários para medidas da referência | web.md proíbe CSS module; tokens evitam hex repetido; nomes prefixados não colidem com shadcn |
| Imagens copiadas para `apps/web/public/catalog/img` e `apps/web/public/catalog/sw`; kits/capa/consultora via `next/image` com `width`/`height`/`sizes` (capa com `preload`); amostras (52px) via `next/image` também | RF-19; arquivos somam ~1,4 MB |
| Metadata da página: `title: { absolute }`, `alternates.canonical`, `openGraph` completo (o objeto da página substitui o do layout raiz) e imagem OG por convenção de arquivo no segmento: `app/(catalog)/catalogo/opengraph-image.jpg` (cópia de `capa.jpg`, 900×520) + `opengraph-image.alt.txt` | RF-19: convenção de arquivo do segmento tem precedência sobre a imagem genérica de `app/opengraph-image.tsx` |
| `addKit` retorna união discriminada: `{ status: "added", cart }` · `{ status: "missing", optionLabel }` · `{ status: "limit" }` | RF-06/RF-17: a UI escolhe o aviso sem lógica própria |
| `WHATSAPP_PHONE` lida no Server Component da página (`loadWebEnv`) e passada por prop ao provider client | `loadWebEnv` usa `process.env` (server); o número é público por natureza (aparece no link) |
| Mensagem do pedido com negrito do WhatsApp (`*…*`), itens numerados, opções em marcadores, itens e total | Pedido do humano: "mensagem formatada, com cada item" |

## Arquivos a Criar/Modificar

### Criar
| Arquivo | Propósito |
|---------|-----------|
| `apps/web/public/catalog/img/*.jpg`, `apps/web/public/catalog/sw/*.jpg` | Cópia das imagens da referência |
| `apps/web/src/content/gift-catalog.ts` | Tipos + dados: kits, paletas, filtros, textos das seções |
| `apps/web/src/content/gift-catalog.test.ts` | Integridade do conteúdo (RF-03) |
| `apps/web/src/lib/catalog/filters.ts` (+ `.test.ts`) | `filterKits(kits, { budget, category })` (RF-04) |
| `apps/web/src/lib/catalog/cart.ts` (+ `.test.ts`) | Tipos do carrinho, `buildLineKey`, `addKit` (retorna faltante ou carrinho novo), `incrementLine`, `decrementLine`, `cartTotals`, `MAX_LINE_QUANTITY` (RF-06, 07, 10, 17) |
| `apps/web/src/lib/catalog/order-message.ts` (+ `.test.ts`) | `buildOrderMessage(cart, kits)` (RF-08) |
| `apps/web/src/lib/catalog/cart-storage.ts` (+ `.test.ts`) | Schema Zod + `parseStoredCart(raw, kits)` / `serializeCart` (RF-09, 12) |
| `apps/web/src/lib/catalog/phone-display.ts` (+ `.test.ts`) | `formatPhoneForDisplay(digits)` (RF-18) |
| `apps/web/src/app/(catalog)/layout.tsx` | Fontes Cardo/Poppins, fundo/cor base do catálogo |
| `apps/web/src/app/(catalog)/catalogo/page.tsx` | Metadata + composição das seções |
| `apps/web/src/app/(catalog)/catalogo/opengraph-image.jpg` + `opengraph-image.alt.txt` | Imagem OG própria (capa) |
| `apps/web/src/components/catalog/cart-provider.tsx` | Client: contexto do pedido, escolhas, toast, storage |
| `apps/web/src/components/catalog/catalog-top-bar.tsx` | Client: marca + botão "Meu pedido" |
| `apps/web/src/components/catalog/catalog-hero.tsx`, `catalog-about.tsx`, `color-guide.tsx`, `how-to-order.tsx`, `catalog-footer.tsx` | Server: seções estáticas |
| `apps/web/src/components/catalog/kit-browser.tsx`, `kit-card.tsx`, `filter-chips.tsx` | Client: filtros + grade + card |
| `apps/web/src/components/catalog/color-picker-sheet.tsx`, `cart-sheet.tsx`, `catalog-toast.tsx` | Client: sheets, toast |
| `apps/web/src/components/catalog/swatch.tsx` | Amostra de cor — componente puro sem `"use client"` (usável no guia server e nos client) |

### Modificar
| Arquivo | Mudança |
|---------|---------|
| `apps/web/src/app/globals.css` | Tokens `--color-catalog-*` no `@theme inline` |
| `apps/web/src/app/sitemap.ts` | Incluir `/catalogo` |
| `specs/ROADMAP.md` | Item LP-15 e status |

## Cobertura de Testes (decisão obrigatória — critérios em .claude/rules/workflow/spec-format.md)

| Nível | Obrigatório? | Justificativa |
|-------|--------------|---------------|
| Unidade | sim | Regra nova: filtros, carrinho/totais em centavos, mensagem do pedido, parser do storage, formatador de telefone, integridade do conteúdo. Derivados dos critérios de aceite do `spec.md` |
| Integração (Testcontainers) | não | Sem schema, sem rota de API, sem invariante de domínio do banco — a página é estática e não fala com a API |
| E2E | pendência (sem infra) | Fluxo de UI novo, mas fora da lista de fluxos críticos obrigatórios (login, venda, captura de lead) e a infra Playwright ainda não existe (REL-01). Neste ciclo o verifier roda **script Playwright avulso** (375px e 1280px) contra o build de produção e registra a saída em `validate.md`; a suíte permanente entra como pendência no handoff |
| Regressão (se BUG-NNN) | n.a. | Não é item do bugs-backlog |

## Migração de Banco

n.a.

## Riscos

| Risco | Probabilidade | Mitigação |
|-------|---------------|-----------|
| Divergência visual em relação à referência ao traduzir CSS para Tailwind | média | Comparação lado a lado por screenshot Playwright (375/1280) da referência (`file://`) × página nova, na QA |
| Mismatch de hidratação por `localStorage` | média | Estado inicial vazio + hidratação em efeito; verifier checa console sem erros |
| `formatBRL` usa NBSP — teste de mensagem comparando com espaço comum falharia | alta | Testes montam o esperado com `formatBRL` para valores e fixam a estrutura; um teste dedicado fixa o texto literal com ` ` |
| `next dev` após `next build` standalone responde 404 (lessons 2026-08-06) | média | Validar com `next build` + `next start`/standalone, ou limpar `.next` antes do dev |
| Token de cor novo colidir com shadcn | baixa | Prefixo `catalog-` |
| Preflight do Tailwind v4 (reset de `font-weight`, margens, `list-style`, `button`, `img` como block) altera o visual em relação à referência | alta | Decisão de repor por utilitário + comparação de estilos computados (critério RF-02) |
| Erro de transcrição nos 23 kits/46 preços/~42 cores | média | Critério RF-03 de igualdade extraída por Playwright contra a referência |
| Contraste AA abaixo do exigido em pares da paleta | certa | Exceção registrada (spec, Restrições) e levada ao humano |

## Definition of Done
- [ ] Critérios de aceite do spec.md atendidos e testados
- [ ] `bun run lint` e `bun run typecheck` limpos nos workspaces afetados
- [ ] `bun run test` verde
- [ ] Build ok (`/catalogo` estática)
- [ ] Validação de navegador (script Playwright avulso em 320/375/1280px contra o build de produção, cobrindo todos os critérios "No navegador" do spec + comparação com a referência) com saída registrada em `validate.md`
- [ ] Conformidade com `.claude/rules/*` e ADRs de `project-memory/decisions/`
- [ ] Handoff cita: exceção de contraste AA + alternativa, E2E pendente (REL-01), sugestão do `select` obrigatório, destino de `pagina-catalogo-referencia/`, conferir `WHATSAPP_PHONE` de produção

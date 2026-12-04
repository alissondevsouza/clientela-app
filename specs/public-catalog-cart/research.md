---
feature: public-catalog-cart
phase: research
created: 2026-12-03
---

# Research: Catálogo público com carrinho (LP-15)

## Código existente relevante

| Arquivo | Uso |
|---|---|
| `pagina-catalogo-referencia/index.html` | Fonte de layout (CSS inline por seção), conteúdo (arrays `P`, `AT`, `CR`, `MN`, `LN`, `GL`, `LO`, `SB`, `FR`, `PELE`, `BUD`, `CAT`) e comportamento (JS inline) |
| `pagina-catalogo-referencia/img/*.jpg` (23) e `sw/*.jpg` (29) | Fotos dos kits/capa/consultora e amostras de cor. `mat1.jpg` não existe de propósito (lista usa mat0, mat2, mat3, mat4) |
| `apps/web/src/lib/whatsapp.ts` | `buildWhatsAppUrl({ phone, message })` — puro, reutilizável no client |
| `apps/web/src/lib/env.ts` | `loadWebEnv()` — `WHATSAPP_PHONE` validada (server only: usa `process.env`) |
| `apps/web/src/lib/format.ts` | `formatBRL(cents)` — `Intl.NumberFormat('pt-BR')`; **atenção**: a saída usa NBSP (U+00A0) entre `R$` e o número |
| `apps/web/src/content/products.ts` + `components/landing/featured-catalog.tsx` | Padrão LP-05: conteúdo estático tipado em `content/`, dinheiro em centavos, `next/image` |
| `apps/web/src/app/layout.tsx` | Root layout: fonte Geist, metadata base, `title.template` `%s | {site}` |
| `apps/web/src/app/sitemap.ts` | Sitemap estático — hoje só `/` |
| `apps/web/src/app/globals.css` | Tailwind v4 (`@theme inline`) — lugar dos tokens de cor |
| `apps/web/package.json` | `@base-ui/react` ^1.6 disponível (Dialog; também tem `toast`, não usado — ver plan) |
| `vitest.config.ts` (raiz) | `environment: node`, inclui só `apps/**/*.test.ts`; **sem alias `@/`** — módulos testados usam import relativo |
| ADR-0017 | Split por host no Caddy; o app web é um só — `/catalogo` fica acessível no domínio raiz sem mudança de infra |

## Defeitos encontrados na referência (base dos RF-10 a RF-19)

1. Dinheiro em float (`39.90 * q`, `de - por`).
2. `draw()` recria a grade a cada troca de filtro: o `<select>` volta à primeira opção (as cores são restauradas, o select não).
3. Restauração do `localStorage` valida só o `id`; `q` inválido vira `NaN` no contador/total.
4. Overlays sem `role="dialog"`, sem foco preso, sem `Esc`, sem trava de scroll; botão "×" sem nome acessível.
5. Link do WhatsApp "desabilitado" só com `pointer-events:none` (continua ativável por teclado, com mensagem vazia).
6. `toast()` não cancela o `setTimeout` anterior: o segundo aviso some cedo.
7. Chips sem `aria-pressed`; `title` com "(Copy)".
8. Número do WhatsApp fixo em 3 lugares (JS, texto, href) — diverge da env do app.
9. Sem limite de quantidade; imagens sem dimensões (layout shift); `rel` sem `noreferrer`.

## Gaps / decisões

- Tailwind não tem as cores/medidas da referência → tokens `catalog-*` no `@theme` + valores arbitrários (`text-[12.5px]`).
- Fontes Cardo/Poppins → `next/font/google` (sem `<link>` externo), aplicadas só no layout do grupo `(catalog)`.
- Seções estáticas (hero, sobre, guia, como encomendar) são Server Components; estado do pedido num provider client que as envolve via `children`.

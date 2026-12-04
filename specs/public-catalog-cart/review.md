---
feature: public-catalog-cart
module: web (landing pública)
phase: review
status: approved
round: 2
created: 2026-12-03
updated: 2026-12-03
depends_on: [spec.md, plan.md, validate.md]
---

# Review: public-catalog-cart (rodada 2)

Revisor de QA novo e neutro (não implementou nem corrigiu o código). Rodada 2 de no máximo 3. Validei tudo do zero, sem assumir que as correções funcionavam.

## Resumo

**A página está aprovada.**

- Lint, typecheck, testes (1944) e build estão verdes.
- Todos os critérios de aceite passam, executados contra o build de produção (detalhes em `validate.md`).
- Os 4 problemas bloqueantes da rodada 1 foram corrigidos, sem regressão:
  - os 23 cards agora batem com a referência com diferença de até 0,2px, e as fotos altas aparecem inteiras;
  - a âncora fica visível em 320px;
  - os 5 testes da mensagem comparam o texto inteiro;
  - a linha do brilho mostra "(Cremoso)".
- Sobram só 3 sugestões, nenhuma bloqueante.

## Rodada 1 → Rodada 2

| # | Achado da rodada 1 | Destino |
|---|---|---|
| 1 | CRÍTICO: fotos de 4 kits cortadas (RF-02) | **Resolvido.** `kit-card.tsx:25-33` repete o CSS da referência (caixa com `aspect-[1.63]` e imagem `block h-full w-full object-cover`, sem `absolute`). Medido nos 23 cards, em 375 e 1280px |
| 2 | Âncora escondida em 320px (RF-21) | **Resolvido.** `catalog-section.tsx:16` usa `scroll-mt-[96px]`. Folga de 16,8px em 320px |
| 3 | Testes da mensagem com `toContain` (RF-08) | **Resolvido.** `order-message.test.ts:63-156`: os 3 casos agora usam `toBe` na mensagem inteira |
| 4 | Brilho sem "(Cremoso)" no pedido | **Resolvido.** Helper único `lib/catalog/option-texts.ts`, usado pela mensagem e pelo sheet, com teste próprio |
| 5 | Sugestão: nota dentro do `<label>` | **Aplicada.** `kit-card.tsx:58-75` usa `aria-describedby` |
| 6 | Sugestão: teste com carrinho vazio | **Aplicada.** `cart.test.ts:38-45` usa um carrinho com uma linha |
| 7 | Sugestão: duas abas | **Mantida** → S3 abaixo |
| 8 | Sugestão: `1e300` descartado | **Mantida** → S2 abaixo |

## Arquivos revisados

- **Modificados:**
  - `apps/web/src/app/globals.css`;
  - `apps/web/src/app/sitemap.ts`;
  - `biome.json`;
  - `specs/ROADMAP.md` (LP-15 como `[>]`).
- **Novos:**
  - `apps/web/src/app/(catalog)/layout.tsx`;
  - `apps/web/src/app/(catalog)/catalogo/{page.tsx, opengraph-image.jpg, opengraph-image.alt.txt}`;
  - `apps/web/src/components/catalog/*` (19 arquivos);
  - `apps/web/src/lib/catalog/*` (6 módulos + 6 testes);
  - `apps/web/src/content/gift-catalog{,.test}.ts`;
  - `apps/web/public/catalog/{img,sw}/*`: 23 + 29 imagens, idênticas byte a byte às da referência. A imagem OG é idêntica à `capa.jpg`.
- **Referência:** `pagina-catalogo-referencia/index.html`.

## Checklist

### Correção e edge cases
- [x] **Lógica correta contra os critérios de aceite.** Todos PASS (ver `validate.md`).
- [x] **Edge cases cobertos:**
  - pedido vazio;
  - quantidade 0, negativa, fracionária, string e `1e300`;
  - limite 99, linhas duplicadas, 5000 linhas no storage;
  - storage corrompido ou indisponível (4 formas);
  - duas cores no mesmo kit;
  - cliques rápidos (mouse, toque, teclado);
  - voltar/avançar; telas baixas e com zoom.
- [x] **Tratamento de erro:**
  - os `catch` do storage têm saída definida (pedido só em memória);
  - a cópia tem mensagem de falha;
  - nenhum `catch` vazio.

### Arquitetura (web.md)
- [x] **Server Components por padrão.** `"use client"` só nas peças interativas: provider, barra, grade, card, filtros, sheets e aviso. Hero, "sobre", guia, "como encomendar", rodapé e `swatch` são server.
- [x] **Estados:** vazio do filtro e vazio do pedido têm mensagem. Não há estado de carregando/erro porque a página é estática (SSG), sem busca de dados.
- [x] **Mobile-first:** testado de 300 a 1280px.
- [x] **Dinheiro:** em centavos inteiros, exibido só via `formatBRL`.
- [x] **Sem dependência nova.** O Dialog vem do `@base-ui/react`, que já estava no projeto.
- n.a. **API:** camadas, Zod de rota, transações, banco e migração não se aplicam, porque a página não fala com a API.

### Segurança e LGPD (security.md)
- [x] **Página pública e estática**, sem dados pessoais e sem formulário. Nenhuma requisição externa ou não-GET durante o uso.
- [x] **Número do WhatsApp** vem de `WHATSAPP_PHONE`. O número da referência não aparece no HTML. Links externos com `rel="noopener noreferrer"`.
- [x] **Logs:** nada é logado.

### Tipos e qualidade (core.md)
- [x] **Tipagem:** sem `any`, sem `as` de conversão e sem `!`. O conteúdo do `localStorage` passa por Zod e é revalidado contra o catálogo.
- [x] **Estilo:** named exports (default só em page/layout), constantes nomeadas e early returns.

### Testes (testing.md)
- [x] **Cada critério de unidade tem teste executável que vem do spec:** 3 × 3990, 150 → 99, 60 + 70, 2 + 3, limites 10000/15000, `5527995130758` e as 5 mensagens comparadas caractere a caractere.
- [x] **Asserts fortes:** `toBe`/`toEqual` no resultado inteiro, e os casos de erro conferem a opção faltante exata.
- [x] **Nenhum teste pulado ou relaxado.**

### Escopo
- [x] **Tasks:** 1.1 a 2.5 implementadas; nada fora do escopo.
- [x] **`biome.json`:** ignora `pagina-catalogo-referencia/` (registrado no Decisions Log). Tirar a linha quando a pasta sair do repositório.

## Problemas Encontrados

Nenhum CRÍTICO nem ALERTA.

| # | Severidade | Descrição | Arquivo | Como corrigir |
|---|-----------|-----------|---------|---------------|
| S1 | SUGESTÃO | **"Adicionar" lê o pedido de uma cópia antiga do estado.** `addToCart` calcula o novo pedido a partir do `cart` guardado no momento do render (`addKit(cart, …)` e depois `setCart(result.cart)`). Se dois cliques acontecem dentro da mesma tarefa JS, o segundo usa o pedido antigo e um clique se perde. Teste: 20 `click()` programáticos seguidos resultaram em 1 unidade. Com uso real (30 cliques de mouse sem intervalo, toques, Enter seguido, duplo clique) a contagem sempre bateu, então não afeta a cliente hoje. Mas o "+" e o "−" já usam atualização funcional e resistem a isso (150 cliques param em 99). | `apps/web/src/components/catalog/cart-provider.tsx:157-174` | Opcional: decidir dentro de `setCart((previous) => …)` com `addKit(previous, …)` e disparar o aviso a partir desse resultado. Exemplo: guardar o status numa variável e chamar `showToast` depois, ou usar um `ref` com o pedido atual. |
| S2 | SUGESTÃO | **Quantidade gigante é descartada em vez de virar 99.** Uma quantidade salva como `1e300` é descartada, porque o `.int()` do Zod só aceita inteiros "seguros". Pela letra do RF-12 ("inteira > 99 vira 99") deveria virar 99. Não gera `NaN` nem erro, e o critério de aceite (150 → 99) passa. | `apps/web/src/lib/catalog/cart-storage.ts:22` | Nenhuma ação necessária. Se quiser seguir a regra à risca: aceitar `z.number().min(1)`, checar `Number.isInteger` e depois limitar a 99. |
| S3 | SUGESTÃO | **Duas abas abertas: a última que grava apaga o pedido da outra.** A referência faz o mesmo e o spec não pede sincronização. | `apps/web/src/components/catalog/cart-provider.tsx:105-115` | Opcional: ouvir o evento `storage` e recarregar o pedido com `readStoredCart`. |

### O que foi checado e **não** é achado

- **Telefone da caixa de contato diferente da referência:** é exigido pelo RF-18 (vem de `WHATSAPP_PHONE`).
- **`<small>` "NATAL ROSA" 6,6px mais largo na medida da caixa:** a diferença é só o espaçamento depois da última letra, que não aparece. Medindo letra por letra, cada uma fica a no máximo 0,3px da referência.
- **Foto das fragrâncias (900×518) com 6,3–6,5% cortado:** a referência corta a mesma foto (6,2%).
- **Sem `aria-modal`:** o Base UI marca `header`, `main` e `footer` com `aria-hidden`, o que tem o mesmo efeito.
- **Contraste AA da paleta:** exceção registrada no spec.

## Testes

- **Suíte:** 1944 testes, 0 falhas (101 arquivos). Do catálogo: 91 testes em 7 arquivos.
- **Cobertura dos critérios de unidade:** RF-03, RF-04, RF-06, RF-07/RF-10, RF-08 (5 casos com `toBe`), RF-09/RF-12, RF-17 e RF-18 estão cobertos.
- **Navegador:** todos os critérios sem teste de unidade foram executados contra o build de produção, em 300 a 1280px. Todos PASS.

## Veredito

**APROVADO.**

- Lint, typecheck, testes e build verdes.
- Todos os critérios de aceite atendidos.
- Nenhum CRÍTICO.
- As 3 sugestões são opcionais.

Continuam pendentes para o handoff:
- E2E permanente (REL-01);
- teste em Safari/iOS, na WebView do WhatsApp e com leitor de tela real;
- conferir o `WHATSAPP_PHONE` de produção.

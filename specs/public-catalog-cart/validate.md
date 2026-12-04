---
feature: public-catalog-cart
module: web (landing pública)
phase: validate
status: passed
round: 2
created: 2026-12-03
updated: 2026-12-03
depends_on: [tasks.md]
---

# Validate: public-catalog-cart (rodada 2)

Escrito por um revisor de QA novo e neutro (não implementou nem corrigiu o código). Tudo abaixo foi **executado de fato** nesta sessão, contra o **build de produção** (servidor standalone), nunca contra `next dev`.

**Resultado:** os quatro comandos estão verdes e **todos os critérios de aceite passam**. Veredito em `review.md`: **APROVADO**.

## Rodada 1 → Rodada 2

| # | Achado da rodada 1 | Situação agora | Prova |
|---|---|---|---|
| 1 | CRÍTICO: fotos de 4 kits cortadas; seção do catálogo 5,39% mais baixa em 1280px | **Resolvido** | Os 23 cards batem com a referência em 375 e 1280px (foto, caixa da foto e card com diferença ≤ 0,2px). Seção do catálogo: Δ 0,03% (375) e 0,02% (1280) |
| 2 | Âncora escondida sob a barra em 320px | **Resolvido** | `scroll-mt-[96px]`. Em 320px sobram 16,8px entre a barra e o título (em 300px, 17,2px) |
| 3 | 3 testes da mensagem com `toContain` | **Resolvido** | Os 5 casos do critério comparam a mensagem inteira com `toBe` |
| 4 | Linha do brilho sem "(Cremoso)" no "Meu pedido" | **Resolvido** | Helper único `lib/catalog/option-texts.ts`. Página nova e referência mostram `Cor do brilho: Tawny Nude (Cremoso)` |
| 5 | Sugestão: nota dentro do `<label>` do `select` | **Aplicada** | Nome acessível agora é só "Fragrância"/"Tipo de pele". A nota fica ligada por `aria-describedby`. Texto visível continua igual ao da referência |
| 6 | Sugestão: teste "não altera o carrinho" com carrinho vazio | **Aplicada** | O teste agora usa um carrinho com uma linha |
| 7 | Sugestão: duas abas se sobrescrevem | **Mantida (fora do spec)** | Confirmado de novo: a última aba que grava vence |
| 8 | Sugestão: quantidade `1e300` é descartada em vez de virar 99 | **Mantida** | Confirmado de novo, sem `NaN` nem erro |

Nenhuma regressão encontrada pelas correções.

## Comandos Executados

| Ferramenta | Comando (na raiz) | Status | Observação |
|------------|-------------------|--------|------------|
| Lint | `bun run lint` | ✅ | `Checked 525 files in 312ms. No fixes applied.` (saída 0) |
| Typecheck | `bun run typecheck` | ✅ | shared, web e api: `Exited with code 0` |
| Testes | `bun run test` | ✅ (1944 passed, 0 failed) | `Test Files 101 passed (101)` · `Tests 1944 passed (1944)` |
| Testes do catálogo | `bunx vitest run apps/web/src/lib/catalog apps/web/src/content/gift-catalog.test.ts` | ✅ (91 passed) | 7 arquivos |
| Integração | n.a. | n.a. | Sem banco e sem rota de API (decisão do `plan.md`) |
| Build | `bun run build` | ✅ | `○ /catalogo` e `○ /catalogo/opengraph-image-1gm80z.jpg` (estáticas). Sem avisos |
| Navegador (Task 3.1) | Playwright avulso, Chromium, contra o standalone | ✅ | Todos os critérios PASS (detalhes abaixo) |

### Como o servidor foi montado (fora do repo)

- `apps/web/.next/standalone` + `.next/static` + `public/` copiados para a pasta de QA da sessão, como no `apps/web/Dockerfile`.
- `PORT=4417 HOSTNAME=127.0.0.1 NODE_ENV=production SITE_URL=http://localhost:3000 API_URL=http://localhost:3001 WHATSAPP_PHONE=5511912345678 node apps/web/server.js`
- Valores das envs tirados de `apps/web/.env.local`. A API **não** estava no ar (`curl :3001` → conexão recusada).
- Scripts escritos por mim nesta rodada, fora do repo: `/tmp/claude-1000/s/146681236846/scratchpad/qa2/*.mjs`. Saídas e screenshots em `/tmp/claude-1000/s/146681236846/scratchpad/qa2/out/`. A pasta é temporária; o que importa está transcrito aqui.
- Ao final: servidor encerrado, `apps/web/.next` removido e `apps/web/next-env.d.ts` regravado com o conteúdo de `git show HEAD:` (o build tinha trocado `./.next/dev/types` por `./.next/types`).

## Resultado por critério de aceite

Legenda: **PASS** = executado e passou · **FAIL** = executado e falhou.

| Critério | Como foi verificado | Resultado |
|---|---|---|
| RF-01 | Build lista `○ /catalogo`. `GET /catalogo` sem cookie e com a API fora → `200`, `x-nextjs-prerender: 1`, `x-nextjs-cache: HIT`, sem `set-cookie`. Sem o header da landing | **PASS** |
| RF-03 (navegador) | Extração referência × nova em 375 e 1280px: 23 cards, 7 seções do guia, textos e paletas dos 8 seletores | **PASS** |
| RF-02 (estilos, alturas, cards, screenshots) | 7 seções, 23 cards e 27 grupos de estilo × referência, em 375 e 1280px + screenshots de página inteira (página rolada antes, para carregar as imagens lazy) | **PASS** |
| RF-03 (unidade) | `gift-catalog.test.ts` | **PASS** |
| RF-04 (unidade) | `filters.test.ts` (limites 10000/15000, categorias, E, vazio). No navegador, a combinação vazia mostra a mensagem | **PASS** |
| RF-05, RF-11 | "Lavanda & Coco" + "Red Alert" → filtro que esconde os kits → volta → as duas escolhas continuam | **PASS** |
| RF-02, RF-13, RF-21d (sheets) | Os 2 sheets em 375×800, 375×640, 1280×800 e 1280×900 × referência | **PASS** |
| RF-20 | ×, Esc e fundo descartam. "Confirmar" vazio só fecha. "Confirmar" aplica texto, amostra e nome acessível. Reabrir marca só a cor aplicada | **PASS** |
| RF-06 | Unidade + navegador ("Escolha: Cor do batom" e "Escolha: Lápis duo de sobrancelha"; contador inalterado; soma das quantidades) | **PASS** |
| RF-07 (navegador) | Linhas, total, economia, "−" remove, "Limpar pedido", linha do brilho com "(Cremoso)" | **PASS** |
| RF-07, RF-10 (unidade) | `cart.test.ts` (3 × 3990 = 11970, economia, decremento) | **PASS** |
| RF-08 (unidade) | `order-message.test.ts`: os 5 casos comparam a mensagem inteira com `toBe` | **PASS** |
| RF-08 (navegador) | `href` decodificado == mensagem do spec, caractere a caractere (297/297). Brilho idem. Nova aba sem `opener`. Copiar ok e negado | **PASS** |
| RF-09, RF-12 (unidade) | `cart-storage.test.ts` | **PASS** |
| RF-09, RF-12 (navegador) | Recarregar; 16 conteúdos salvos inválidos; 4 formas de storage indisponível | **PASS** |
| RF-13 | role/nome/×; Esc, fundo e × fecham e devolvem o foco; 50 Tabs sem escapar; fundo não rola | **PASS** |
| RF-14 | Pedido vazio: "Enviar" é `<button disabled>` sem `href`; "Copiar" `disabled`; Tab não chega neles | **PASS** |
| RF-15 | 2º aviso 0,3 s, 1,0 s e 1,6 s depois do 1º: visível até ~1,72 s. Aviso de cópia por cima do sheet, fora de `aria-hidden` | **PASS** |
| RF-16 | `aria-pressed` nos chips e amostras; 0 `<img>` sem `alt`; `select` pelo rótulo exato; Diminuir/Aumentar; foco visível em 9 tipos de controle | **PASS** |
| RF-17 | Unidade + navegador (+ até 99 e desabilitado; adicionar com a linha em 99 → aviso de limite) | **PASS** |
| RF-18 | Unidade + HTML do build | **PASS** |
| RF-19 | HTML do build: title, description, canonical, OG, twitter, sitemap, preload da capa; movimento reduzido | **PASS** |
| RF-21 | 300 a 1280px: sem rolagem horizontal; âncora abaixo da barra (inclusive em 320px); `small` = "NATAL ROSA" | **PASS** |
| Comandos | lint, typecheck, test, build | **PASS** |

## Saída Relevante

### RF-02 — alturas das seções (±3%)

```
                 375px                       1280px
topbar   ref=64.0    novo=64.0    Δ=0.00%  | ref=64.0    novo=64.0    Δ=0.00%
hero     ref=643.9   novo=644.0   Δ=0.02%  | ref=916.9   novo=916.5   Δ=0.04%
about    ref=661.5   novo=661.5   Δ=0.00%  | ref=310.0   novo=310.0   Δ=0.00%
catalog  ref=11986.3 novo=11990.3 Δ=0.03%  | ref=4481.5  novo=4482.5  Δ=0.02%
guide    ref=1906.8  novo=1906.8  Δ=0.00%  | ref=1205.1  novo=1205.1  Δ=0.00%
how      ref=827.0   novo=827.0   Δ=0.00%  | ref=513.0   novo=513.0   Δ=0.00%
footer   ref=125.0   novo=125.0   Δ=0.00%  | ref=74.0    novo=74.0    Δ=0.00%
documento ref=16244  novo=16249           | ref=7594    novo=7595
```

A ordem das seções é a mesma nas duas larguras.

### RF-02 — os 23 cards (foto, caixa da foto e altura do card × referência, tolerância 1px)

As três proporções de foto foram conferidas. Exemplos em 375px:

```
Mimo de Natal (900×552)        img ref=341.0x209.2 novo=341.0x209.4 | card ref=462.2 novo=462.4
Banho Perfumado (900×518)      img ref=341.0x209.2 novo=341.0x209.2 | card ref=505.2 novo=505.2
Kit Básico TimeWise (900×787)  img ref=341.0x298.2 novo=341.0x298.4 | card ref=594.2 novo=594.4
Presente MKMen (900×787)       img ref=341.0x298.2 novo=341.0x298.4 | card ref=563.2 novo=563.4
Experiência Premium (900×787)  img ref=341.0x298.2 novo=341.0x298.4 | card ref=614.2 novo=614.4
```

- **Cards fora da tolerância:** 0 de 23 em 375px e 0 de 23 em 1280px.
- **Corte das fotos:**
  - fotos 900×787 e 900×552: aparecem inteiras, como na referência (corte 0,0–0,3%, que vem só do arredondamento do `next/image`);
  - foto 900×518 (fragrâncias): corte de 6,3–6,5%, praticamente igual ao da referência (6,2%). A referência também corta essa foto.
- **Screenshot lado a lado** do card TimeWise (`card-side-TimeWise.png`): visualmente idêntico. Os tubos aparecem inteiros.

### RF-02 — estilos computados (375 e 1280px, todos iguais à referência)

- Tipografia de `h1`/`h2`/`h3` do card: Cardo 700, `rgb(67,76,58)`. O `h1` tem 38px em 375 e 64px em 1280.
- Texto do `p` do hero e do `li` do card: Poppins, `line-height: normal`.
- Cores de fundo: `body` `rgb(255,244,242)`, hero `rgb(255,215,216)`, botão "Adicionar" `rgb(207,79,94)`.
- Card: raio 18px, borda 1,5px dourada, sombra.
- Chips: padding 7px/14px, fonte 12,5px.
- Colunas da grade em 1280px: `310.656px 310.672px 310.656px` nas duas páginas.
- Também iguais: marca, botão "Meu pedido", preço, etiqueta, `select`, botão de cor, pílulas, foto da Laís, passos, caixa de contato, rodapé, CTA, selo e moldura da capa.

### RF-03 — conteúdo × referência

- **23 cards:** iguais nos dois tamanhos (nome, itens, por, de, economize, etiqueta, rótulo + nota do `select`, opções, botões "Escolher: …").
- **Guia de cores:** 7 seções iguais, com 12, 13, 4, 2, 7, 2 e 2 amostras.
- **Paletas dos 8 seletores:** iguais (título, subtítulo, nomes e acabamentos).
- **Textos** da barra, do hero, do "sobre", dos filtros, dos títulos, dos passos e do rodapé: iguais.
- **Única diferença:** o telefone da caixa de contato. É de propósito: o RF-18 manda usar `WHATSAPP_PHONE`. A referência mostra `(27) 99513-0758`; a página nova mostra `(11) 91234-5678`, que é o valor do `.env.local`.

### RF-21 — âncora e largura

```
[300]  barra 89px | h2.top=106.2  barra.bottom=89.0  → folga 17.2px
[320]  barra 89px | h2.top=105.8  barra.bottom=89.0  → folga 16.8px
[340]  barra 64px | h2.top=106.3  barra.bottom=64.0  → folga 42.3px
[375]  barra 64px | h2.top=106.5  barra.bottom=64.0  → folga 42.5px
[1280] barra 64px | h2.top=105.5  barra.bottom=64.0  → folga 41.5px
```

- Também passa em 360, 414, 700 e 768px, e com `prefers-reduced-motion`.
- `scrollWidth <= innerWidth` em todas as larguras de 300 a 1280px.
- **`small` do hero:** o texto é `"NATAL ROSA"`. Na tela, a posição de cada letra fica a no máximo 0,3px da referência.

### RF-08 — mensagem no navegador

- **Carrinho do exemplo do spec** (2× Mimo de Natal com Red Alert + 1× Encanto Perfumado com Lavanda & Coco):
  - o `href` começa com `https://wa.me/5511912345678?text=`;
  - o texto decodificado é **idêntico** à mensagem do spec: 297 de 297 caracteres, com NBSP depois de `R$`.
- **Brilho:** a mensagem traz `   • Cor do brilho: Tawny Nude (Cremoso)`, igual ao esperado caractere a caractere.
- **Nova aba:** o clique abre o WhatsApp com `window.opener === null`. Enviar não esvazia o pedido.
- **Copiar:** a área de transferência recebe a mesma mensagem e aparece "Texto copiado ✓". Com a área de transferência negada, aparece "Não foi possível copiar".

### RF-19 / RF-18 — HTML do build (`/catalogo`)

```
<title>Catálogo Natal Rosa · Experiência Laís</title>   (um único <title>)
description = "Presentes Mary Kay escolhidos com carinho. Monte seu pedido e envie direto pelo WhatsApp."
canonical   = http://localhost:3000/catalogo
og:title / og:description iguais ao título e à descrição; og:url=…/catalogo; og:site_name="Experiência Laís"; og:locale=pt_BR; og:type=website
og:image = …/catalogo/opengraph-image-1gm80z.jpg (home: /opengraph-image?…) → 200 image/jpeg, 53954 bytes, 900×520
og:image:alt = "Presentes Mary Kay com sacola de presente"; twitter:card = summary_large_image
sitemap.xml: <loc>http://localhost:3000/</loc> <loc>http://localhost:3000/catalogo</loc>
capa: <link rel="preload" as="image"> e <img> sem loading="lazy"; 53 de 54 imagens com loading="lazy"; todas com width/height e alt
WhatsApp: (11) 91234-5678   ← dígitos de WHATSAPP_PHONE
"Chamar no WhatsApp": href=https://wa.me/5511912345678?text=<mensagem fixa codificada>, target=_blank, rel="noopener noreferrer"
Instagram: rel="noopener noreferrer"; número da referência (27 99513…) ausente do HTML
```

### Sheets (RF-02, RF-13, RF-21d)

- **Título:** Cardo 26px 700 `rgb(67,76,58)`. **Texto:** Poppins `rgb(94,99,86)`.
- **Sheet:** fundo `rgb(255,244,242)`, `border-top: 4px solid rgb(201,160,74)`, `max-width` 520px, padding 18px.
- **Fundo escuro:** `rgba(40,45,35,0.55)`. O pixel fora do sheet é idêntico ao da referência.
- **Posição e tamanho:** iguais à referência ao pixel nos 8 casos (2 sheets × 4 viewports).
  - Abaixo de 700px: colado na base, raio `22px 22px 0 0`.
  - A partir de 700px: centralizado, raio 22px.
- **Altura máxima:** 704px em 800px de altura, 563,2px em 640px e 792px em 900px (= 88%). A regra CSS usa `88dvh`.

### RF-13 — diálogos

- Nos 2 sheets, em 375 e 1280px, testei os 3 modos de fechar (Esc, fundo e "×").
- Em todos os casos:
  - o elemento tem `role="dialog"` com nome ("Cor do batom" / "Meu pedido");
  - o botão "×" tem `aria-label="Fechar"`;
  - o foco entra no sheet;
  - 25 Tabs + 25 Shift+Tabs (40ms entre teclas) não saem do sheet;
  - roda do mouse e PageDown não rolam o fundo (`body` com `overflow: hidden`);
  - ao fechar, o foco volta ao botão que abriu.
- Com o sheet aberto, `header`, `main` e `footer` ficam ocultos (`aria-hidden`).

### RF-15 — avisos

- **Dois avisos seguidos:** o 2º foi disparado 0,3 s, 1,0 s e 1,6 s depois do 1º. Nos três casos ele ficou com opacidade 1 e o texto certo em todas as ~91 amostras até 1,5 s. Começou a sumir só em ~1,72 s.
- **Aviso de cópia com o sheet aberto:**
  - o pixel do aviso é oliva puro `(67,76,58)`, ou seja, não fica escurecido pelo fundo;
  - a região `role="status" aria-live="polite"` é a única da página e não tem ancestral `aria-hidden` nem `inert`.

### RF-16 — acessibilidade

- **Chips:** só "Todos" e "Tudo" começam com `aria-pressed="true"`. Depois de clicar, a marcação acompanha o chip escolhido. Cada grupo está num `fieldset` com `legend` ("Orçamento", "Categoria").
- **Imagens:** 0 `<img>` sem `alt` depois de hidratar. As miniaturas do pedido usam `alt=""`.
- **Selects:**
  - `getByLabel("Fragrância", { exact: true })` acha 3 e `getByLabel("Tipo de pele", { exact: true })` acha 2;
  - o nome acessível é exatamente "Fragrância", e a nota " · Sob encomenda" vem por `aria-describedby`;
  - a nota visível é igual à da referência ("Tipo de pele · Sem sacola").
- **Foco por Tab:** a moldura rosa de 2px aparece em chip, "Adicionar ao pedido", "Meu pedido", botão de cor, `select`, "Ver os presentes" e "Chamar no WhatsApp". Na amostra marcada, o foco muda o `outline-offset` de 0 para 2px.

### RF-09, RF-12 — navegador

Sem `pageerror`, sem erro ou aviso de console e sem `NaN` em nenhum caso.

- **Recarregar:** o pedido volta (contador 3, fragrância e linhas).
- **Rede:** nenhuma requisição externa e nenhuma requisição não-GET durante o fluxo.
- **Voltar/avançar** (`/catalogo` → `/` → voltar → avançar → voltar): o pedido se mantém.
- **Conteúdo salvo inválido** (contador → o que foi regravado):
  - JSON quebrado, objeto, formato antigo, `null` → 0, `[]`;
  - kit inexistente + válido → 2;
  - quantidades 0, negativa, fracionária ou string → 0;
  - cor fora da paleta, `select` fora da lista, cor obrigatória faltando, opção que o kit não tem, `select` ausente → 0;
  - 150 → 99 (regravado 99); duplicadas 60+70 → 99; 2+3 → 5;
  - lista com 5000 linhas iguais → 99;
  - `1e300` → 0 (descartado, ver sugestão S2).
- **Storage indisponível:** testei 4 formas: `getItem`/`setItem` lançando, `window.localStorage` lançando ao acessar, cota cheia, e `localStorage === null`. Nas 4, a página carrega, aparece "Adicionado ao pedido ✓", o contador vai de 1 a 2 e a linha aparece no pedido.

### Tentativas de quebrar (além dos critérios)

| Teste | Resultado |
|---|---|
| 30 cliques de mouse sem intervalo; 5 toques; 10 Enter sem intervalo; duplo clique | contagem exata ✅ |
| 20 `click()` programáticos na **mesma** tarefa JS | ⚠️ conta só 1 (estado lido do fechamento do render — sugestão S1). Com cliques reais não acontece |
| 150 `click()` programáticos no "+" | para em 99 ✅ (usa atualização funcional) |
| Só teclado: cor (Tab/Espaço/Confirmar) → Adicionar | ✅; o foco volta ao botão "Cor do batom: Red Alert" |
| Duas cores no mesmo kit; trocar uma | nomes acessíveis distintos; linha nova; mensagem com as duas opções e "cada" ✅ |
| `prefers-reduced-motion` | aviso com `transition-property: none` ✅ |
| Tela baixa (320×256, 640×400, 375×480) com 10 linhas | sheet ≤ 88% da altura, rolável, "Limpar pedido" alcançável, sem rolagem horizontal ✅ |
| Duas abas abertas | ⚠️ a última que grava vence (igual à referência; fora do spec) |

Erros de console, `pageerror`, falhas de requisição e respostas 4xx/5xx foram monitorados em todos os scripts: **nenhum** na página nova.

## Pendências

- **E2E permanente** (Playwright no repo) continua pendente (REL-01). Esta validação é por script avulso e não fica no repositório.
- **Não verificado:**
  - leitor de tela real (NVDA/VoiceOver); só a árvore de acessibilidade e os atributos;
  - Safari/iOS e a WebView do WhatsApp; só Chromium, onde `dvh` = `vh`;
  - a prévia real do link no WhatsApp (as tags OG foram conferidas no HTML);
  - o número de produção de `WHATSAPP_PHONE` (usei o valor de exemplo do `.env.local`).
- **Contraste AA:** não tratado como achado (exceção registrada no spec).

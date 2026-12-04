---
feature: catalog-products-update
module: web (catálogo público)
phase: spec
status: approved
size: M
created: 2026-12-04
updated: 2026-12-04
---

# Spec: Atualização dos produtos do catálogo público (LP-16)

## O Que

Atualizar o conteúdo do catálogo `/catalogo` (LP-15, `specs/public-catalog-cart`) para a nova lista de produtos da referência `novo-catalogo/index.html` (+ `img/`, `sw/`), na raiz do repositório. O carrinho, a persistência do pedido e o envio pelo WhatsApp **não mudam**.

O que muda na referência nova em relação ao catálogo publicado:

1. **8 kits novos** no início da lista (os 23 kits atuais continuam iguais, na mesma ordem relativa, depois deles) — total de 31.
2. Os 8 kits novos **não têm preço "de"** (só o preço "por"); o card deles mostra "Preço de Natal" no lugar de "de R$ X / economize R$ Y".
3. Filtro de orçamento passa de 4 para **5 faixas** ("Até R$ 100" é dividida em "Até R$ 80" e "R$ 80 a R$ 100").
4. 8 fotos novas em `img/` (as 23 fotos antigas e as 29 amostras de `sw/` são idênticas byte a byte às já publicadas).

Layout, paletas de cores, mensagem do pedido e demais comportamentos são os mesmos. **Duas correções em relação à referência** foram decididas pelo agente e ficam sinalizadas ao humano no handoff: RF-06 (linha "Você economiza" some quando a economia é zero) e RF-08 (subtítulos do guia de cores passam a citar os kits novos).

## Por Que

A consultora mudou os produtos da campanha. A página publicada precisa mostrar a lista nova sem alterar o fluxo que as clientes já usam. Pedido do humano em 2026-12-04.

## Requisitos

- **RF-01** — `GIFT_KITS` tem os **31 kits** da referência nova, **na ordem da referência** (`P` no script de `novo-catalogo/index.html`): `minienc`, `minimag`, `corpo`, `maos`, `beijo`, `matte`, `delin`, `miniolhar`, depois os 23 atuais (`mimo` … `prem`) sem nenhuma alteração de id, nome, itens, preços, categorias, etiqueta, nota ou opções. Os ids dos kits atuais **não mudam** (pedidos salvos no navegador das clientes continuam válidos).
- **RF-02** — Os 8 kits novos têm exatamente o conteúdo da referência (preços em centavos inteiros):

  | id | Nome | Foto | Por | Itens | Categorias | Etiqueta | Opções |
  |---|---|---|---|---|---|---|---|
  | `minienc` | Mini Encanto | `minienc.jpg` | 4290 | Modern Charm Deo Colônia 10 ml · Embalagem de presente | Perfumaria, Para ela | EDIÇÃO LIMITADA | — |
  | `minimag` | Mini Magnético | `minimag.jpg` | 4290 | Magnetic Passion Edge Deo Parfum 10 ml · Embalagem de presente | Perfumaria, Para ele | EDIÇÃO LIMITADA | — |
  | `corpo` | Corpo Perfumado | `corpo.jpg` | 4490 | Hidratante Desodorante Corporal 200 g · Embalagem de presente | Autocuidado | — | select "Fragrância": Amora & Baunilha, Maçã & Amêndoa, Lavanda & Coco (sem nota) |
  | `maos` | Mãos de Seda | `maos.jpg` | 4890 | Deo Hidratante para as Mãos 85 g · Embalagem de presente | Autocuidado | — | select "Versão": Satin Hands Citrus, Satin Hands sem fragrância |
  | `beijo` | Beijo Cremoso | `beijo.jpg` | 5790 | Batom Cremoso · Embalagem de presente | Maquiagem | — | cor "Cor do batom": paleta Batom Cremoso (13) |
  | `matte` | Boca Matte | `matte.jpg` | 6190 | Batom Matte · Embalagem de presente | Maquiagem | — | cor "Cor do batom": paleta Batom Matte Nude (4) |
  | `delin` | Olhar Delineado | `delin.jpg` | 7180 | Lápis para os Olhos At Play · Lápis Duo de Sobrancelha At Play | Maquiagem | — | cores "Lápis de olhos" (2) e "Lápis duo de sobrancelha" (2) |
  | `miniolhar` | Mini + Olhar | `miniolhar.jpg` | 7880 | Modern Charm Deo Colônia 10 ml · Lápis para os Olhos At Play | Perfumaria, Maquiagem, Para ela | EDIÇÃO LIMITADA | cor "Lápis de olhos" (2) |

  Nenhum dos 8 tem preço "de" nem nota. As paletas são as **mesmas constantes** já usadas pelos kits atuais (não duplicar listas de cores).
- **RF-03** — As 8 fotos novas (`beijo`, `corpo`, `delin`, `maos`, `matte`, `minienc`, `minimag`, `miniolhar`, todas `.jpg` de 900×552) são servidas de `apps/web/public/catalog/img/`, cópias idênticas (byte a byte) às de `novo-catalogo/img/`. Nenhuma outra imagem publicada muda.
- **RF-04** — Preço "de" passa a ser **opcional** no kit. Card de kit **com** preço "de": igual a hoje ("de R$ X" riscado + "economize R$ Y"). Card de kit **sem** preço "de": no mesmo lugar e com o mesmo estilo do "economize", mostra apenas o texto **"Preço de Natal"** (sem valor riscado), como na referência.
- **RF-05** — Economia do pedido: kit sem preço "de" contribui com **zero** para "Você economiza". O total do pedido soma o preço "por" normalmente.
- **RF-06** — (correção em relação à referência) No sheet "Meu pedido", a linha "Você economiza R$ X nos kits" **só aparece quando a economia é maior que zero**. Na referência, um pedido só com kits novos mostra "Você economiza R$ 0,00 nos kits". Vale também para o pedido vazio (hoje mostra "R$ 0,00"). É a **única** mudança visível no carrinho.
- **RF-07** — Filtro de orçamento com 5 opções, nesta ordem: **Todos · Até R$ 80 · R$ 80 a R$ 100 · R$ 100 a R$ 150 · Acima de R$ 150**. Faixas (preço "por"): "Até 80" = ≤ R$ 80,00; "80 a 100" = > R$ 80,00 e ≤ R$ 100,00; "100 a 150" = > R$ 100,00 e ≤ R$ 150,00; "Acima" = > R$ 150,00. Filtro de categoria e combinação por E inalterados. Aparência e comportamento dos chips inalterados (apenas um chip a mais).
- **RF-08** — (correção em relação à referência) O subtítulo de cada seção do "Guia de cores" lista **todos** os kits que usam aquela paleta, na ordem do catálogo, separados por " · " (a referência nova não incluiu os kits novos):

  | Seção | Subtítulo |
  |---|---|
  | Batom Líquido Matte At Play | Mimo de Natal · Dupla Encantadora |
  | Batom Cremoso | Beijo Cremoso · Carinho Especial |
  | Batom Matte Nude | Boca Matte · Boca de Diva |
  | Lápis Labial Nude | Boca de Diva |
  | Brilho Labial Unlimited | Lábios de Luxo |
  | Lápis para os Olhos At Play | Olhar Delineado · Mini + Olhar · Olhar Poderoso |
  | Lápis Duo de Sobrancelha At Play | Olhar Delineado · Olhar Poderoso |

  Títulos, ordem das seções e amostras do guia não mudam.
- **RF-09** — Nada mais muda: textos do hero (selo "a partir de R$ 39,90" continua sendo o menor preço), "sobre", "como encomendar", rodapé, metadata, mensagem do pedido (formato do RF-08 da spec LP-15), chave e formato do `localStorage`, abertura automática do carrinho, "Continuar comprando", número do WhatsApp vindo de `WHATSAPP_PHONE`. O número fixo e o botão "Copiar texto do pedido" da referência **não** são reintroduzidos.
- **RF-10** — Os kits novos funcionam no fluxo existente como qualquer outro: `select` vem com a primeira opção selecionada; kit com cor exige a escolha antes de adicionar ("Escolha: {opção}"); a mensagem do WhatsApp lista as opções escolhidas (ex.: `Versão: Satin Hands Citrus`, `Lápis de olhos: Matte Black`).

## Critérios de Aceite

- [ ] (RF-01) Teste de conteúdo: `GIFT_KITS` tem 31 ids únicos na ordem exata da referência; os 23 kits antigos mantêm id, preço "por" e preço "de" atuais; quando existe, o preço "de" é inteiro e maior que o "por". Na QA: comparação campo a campo dos 23 kits antigos com a versão de `main` (nenhum campo muda).
- [ ] (RF-02) Teste de conteúdo: cada um dos 8 kits novos tem nome, itens, preço, categorias, etiqueta, `select`/`picks` da tabela; nenhum tem preço "de" nem nota; as paletas dos `picks` são as mesmas referências (`toBe`) das constantes existentes.
- [ ] (RF-03) Teste de conteúdo: toda imagem referenciada existe em `public/`; conferência por `cmp` de que as 8 fotos novas são idênticas às de `novo-catalogo/img/` e que nenhuma outra imagem de `public/catalog/` mudou (`git status`).
- [ ] (RF-04) Na página (Playwright, 375px e 1280px): card "Mini Encanto" mostra "R$ 42,90" e "Preço de Natal", sem texto riscado nem "economize"; card "Mimo de Natal" continua com "de R$ 49,90" e "economize R$ 10,00".
- [ ] (RF-05) Teste de unidade de `cartTotals`: carrinho com kit sem preço "de" + kit com preço "de" → total soma os dois, economia conta só o segundo; carrinho só com kits sem preço "de" → economia 0.
- [ ] (RF-06) Na página: pedido só com "Mini Encanto" não mostra "Você economiza"; ao adicionar "Mimo de Natal" passa a mostrar "Você economiza R$ 10,00 nos kits"; pedido vazio não mostra a linha.
- [ ] (RF-07) Teste de unidade de `filterKits` nos limites: 8000 entra em "Até 80" e não em "80 a 100"; 8001 e 10000 entram em "80 a 100"; 10001 entra em "100 a 150"; 15000 em "100 a 150"; 15001 em "Acima". Teste de conteúdo: rótulos dos 5 chips na ordem. Com os dados reais: "Até 80" devolve exatamente `minienc, minimag, corpo, maos, beijo, matte, delin, miniolhar, mimo, dupla`.
- [ ] (RF-08) Teste de conteúdo: títulos e subtítulos das 7 seções iguais à tabela; teste que deriva, para cada seção, os nomes dos kits que usam a paleta (ordem do catálogo) e compara com o subtítulo.
- [ ] (RF-09) Testes existentes de mensagem, carrinho e storage continuam verdes **sem alteração de expectativa**; na página, o fluxo adicionar → carrinho abre → "Enviar pedido pelo WhatsApp" gera link `wa.me/{WHATSAPP_PHONE}` com a mensagem no formato atual; não existe botão "Copiar texto do pedido".
- [ ] (RF-10) Na página: "Boca Matte" sem cor → aviso "Escolha: Cor do batom" e nada é adicionado; "Mãos de Seda" com "Satin Hands sem fragrância" → linha do pedido e mensagem mostram `Versão: Satin Hands sem fragrância`; "Olhar Delineado" com as duas cores → mensagem lista as duas opções.
- [ ] (geral) Sem overflow horizontal em 320px, 375px e 1280px; os 5 chips de orçamento cabem (quebram linha) em 320px; `bun run lint`, `bun run typecheck`, `bun run test` e build do web verdes.

## Fora de Escopo

- Qualquer mudança no carrinho (exceto a linha de economia do RF-06), na mensagem do pedido, no `localStorage` ou no número do WhatsApp.
- Catálogo vindo do CRM/banco (continua estático, ADR-0029).
- Ajuste de contraste da paleta e E2E permanente (pendências já registradas em `known-issues.md`).
- Apagar a pasta `novo-catalogo/` (é do humano; fica fora do commit).

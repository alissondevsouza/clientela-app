---
feature: public-catalog-cart
module: web (landing pública)
phase: spec
status: approved
size: M
created: 2026-12-03
updated: 2026-12-03
---

# Spec: Catálogo público com carrinho e pedido pelo WhatsApp (LP-15)

## O Que

Nova rota pública `/catalogo` no app web: a página do catálogo "Natal Rosa · Experiência Laís", que a consultora envia às clientes. A cliente filtra os kits, escolhe opções (cor, fragrância, tipo de pele), adiciona ao pedido (carrinho) e, ao finalizar, abre o WhatsApp da consultora com uma **mensagem formatada** listando cada item do pedido.

A referência visual e de conteúdo é `pagina-catalogo-referencia/index.html` (+ `img/`, `sw/`) na raiz do repositório. A página nova deve ter **o mesmo layout** (estrutura, ordem de seções, cores, tipografia, espaçamentos, raios, bordas, sombras, breakpoints) e o mesmo conteúdo (textos, 23 kits, preços, listas de cores), corrigindo os defeitos listados em RF-10 a RF-21.

## Por Que

A consultora precisa de um link único para mandar às clientes escolherem os presentes de fim de ano sem trocar dezenas de mensagens. O pedido chega pronto e legível no WhatsApp dela. Hoje a página existe só como HTML avulso fora do app (sem deploy, com bugs). Pedido direto do humano em 2026-12-03 (item LP-15 do roadmap).

## Requisitos

### Página e layout

- **RF-01** — Existe a rota pública `/catalogo`, estática (SSG, sem dependência de API/banco em runtime), sem autenticação. Não usa o header da landing (`SiteHeader`); tem o cabeçalho próprio da referência.
- **RF-02** — A página reproduz o layout da referência, na mesma ordem: (1) barra superior fixa (sticky) com a marca "NATAL ROSA / Experiência Laís" e o botão "Meu pedido" com contador; (2) hero rosa com título "Presentear é cuidar", foto de capa emoldurada, selo "a partir de R$ 39,90 · embalagem inclusa" e CTA "Ver os presentes" (âncora para o catálogo); (3) "Olá, eu sou a Laís!" com foto e pílulas; (4) "Qual presente combina?" com dois grupos de filtros e a grade de cards; (5) "Guia de cores" com as 7 seções de amostras; (6) "Como encomendar" com 3 passos e a caixa de contato; (7) rodapé. Paleta (`#FFD7D8`, `#FFF4F2`, `#434C3A`, `#CF4F5E`, `#C9A04A`, `#A8802F`, `#5E6356`, `#E6D3A3`), fontes (Cardo nos títulos, Poppins no corpo), tamanhos, raios, bordas e sombras iguais aos da referência. Breakpoints da referência preservados (seção "sobre" em 1 coluna até 560px; sheets viram modal centralizado a partir de 700px).
- **RF-03** — Conteúdo idêntico ao da referência: os 23 kits (nome, itens, preço "por", preço "de", categorias, etiqueta, nota, opções `sel`/`pick`), as listas de cores (At Play 12, Cremoso 13, Matte Nude 4, Lápis labial 2, Brilho 7, Lápis de olhos 2, Sobrancelha 2), fragrâncias, tipos de pele e todos os textos. Preços vivem em **centavos inteiros** no código. As imagens de `img/` e `sw/` são servidas pelo app (copiadas para `apps/web/public/`).
- **RF-04** — Filtros: orçamento (Todos · Até R$ 100 · R$ 100 a R$ 150 · Acima de R$ 150) e categoria (Tudo · Maquiagem · Perfumaria · Autocuidado · Para ele · Para ela), combinados por E. Faixas: "Até 100" = preço ≤ R$ 100,00; "100 a 150" = > R$ 100,00 e ≤ R$ 150,00; "Acima" = > R$ 150,00. Combinação sem resultado mostra "Nenhum presente nessa combinação. Tente outro filtro.".
- **RF-05** — Card do kit: foto, etiqueta (quando houver), nome, lista de itens, nota, opção por `select` (fragrância/tipo de pele) e/ou botões "Escolher: {opção}" que abrem o seletor de cores (sheet) com amostras; preço "por", "de" riscado e "economize R$ X"; botão "Adicionar ao pedido".
- **RF-20** — Seletor de cores (sheet): título = nome da opção (ex.: "Cor do batom"), subtítulo = nome do kit; lista as amostras da paleta (imagem ou cor sólida, nome e acabamento quando houver). Tocar numa amostra apenas **marca** a cor (destaque visual + estado selecionado); só "Confirmar" aplica a escolha. Fechar por "×", `Esc` ou clique no fundo **descarta** a marcação. Ao reabrir, a cor já aplicada vem marcada. Depois de aplicada, o botão do card mostra a amostra e o texto `{cor}` ou `{cor} · {acabamento}` (igual à referência) e tem nome acessível `{opção}: {cor}` (ex.: "Cor do batom nude: Belissimo Nude") — na referência o nome da opção sumia, ambíguo em kits com dois seletores. "Confirmar" sem nenhuma cor marcada apenas fecha.
- **RF-06** — Adicionar ao pedido: se faltar alguma escolha de cor obrigatória, **não adiciona** e avisa "Escolha: {nome da primeira opção faltante}". Caso contrário adiciona 1 unidade; o mesmo kit com as **mesmas opções** soma quantidade na mesma linha, opções diferentes geram linhas distintas. Aviso "Adicionado ao pedido ✓" e contador do cabeçalho atualizado (soma das quantidades). Kits com `select` usam a opção exibida no `select` (a primeira vem selecionada por padrão, como na referência — mantido de propósito).
- **RF-07** — Sheet "Meu pedido": lista as linhas (miniatura, nome, opções, preço unitário, controles − / +), total, "Você economiza R$ X nos kits", botão "Enviar pedido pelo WhatsApp", "Copiar texto do pedido", nota "Nada é cobrado aqui…" e "Limpar pedido". Diminuir de 1 remove a linha. Pedido vazio mostra "Seu pedido está vazio. Adicione um presente do catálogo.".
- **RF-08** — "Enviar pedido pelo WhatsApp" abre, em nova aba, `https://wa.me/{WHATSAPP_PHONE}?text={mensagem}` — o número vem da env `WHATSAPP_PHONE` já existente (fonte única; nada de número fixo no código). A mensagem segue **exatamente** este formato (valores via `formatBRL`; linha "cada" só quando quantidade > 1; linhas de opção só quando houver):

  ```
  *Novo pedido — Catálogo Natal Rosa*

  Olá, Laís! Quero fazer uma encomenda:

  *1.* 2x Mimo de Natal — R$ 79,80
     • Cor do batom: Red Alert
     • R$ 39,90 cada
  *2.* 1x Encanto Perfumado — R$ 99,90
     • Fragrância: Lavanda & Coco

  *Itens:* 3
  *Total:* R$ 179,70

  Pode confirmar disponibilidade e prazo?
  ```

  Detalhes exatos: o espaço depois de `R$` é o NBSP (U+00A0) que `formatBRL` gera; cada linha de marcador começa com exatamente 3 espaços + `• `; linhas separadas por `\n`, sem `\n` no final. O link tem `rel="noopener noreferrer"`.

  Opção de brilho com acabamento aparece como `Cor do brilho: Tawny Nude (Cremoso)`. "Copiar texto do pedido" copia a mesma mensagem e confirma com "Texto copiado ✓" (ou "Não foi possível copiar" em falha).
- **RF-09** — O pedido persiste no `localStorage` do navegador (sobrevive a recarregar a página) e nenhum dado pessoal é coletado, enviado à API ou logado (LGPD: a página não tem formulário). Se o `localStorage` estiver indisponível ou lançar erro na leitura ou na gravação (cookies bloqueados, WebView sem DOM storage, cota cheia), a página funciona normalmente com o pedido **só em memória**, sem erro visível nem exceção não tratada. Enviar o pedido pelo WhatsApp **não** esvazia o pedido (como na referência — a cliente pode voltar e ajustar).

### Correções em relação à referência

- **RF-21** — Ajustes de layout onde a referência quebra: (a) a grade de cards não estoura a largura em telas < 322px (`minmax(min(290px,100%),1fr)`); (b) a âncora `#catalogo` não fica escondida sob a barra fixa (`scroll-margin-top`); (c) o texto "NATAL ROSA" do hero é escrito sem espaços entre letras no HTML (espaçamento por `letter-spacing`, mesmo visual) para não ser lido letra a letra; (d) altura máxima dos sheets em `88dvh` (o `88vh` da referência corta o conteúdo sob a barra do navegador no celular).
- **RF-10** — Dinheiro: todo cálculo (subtotal, total, economia) em centavos inteiros; nunca float. Exibição só via `formatBRL`.
- **RF-11** — Seleção de `select` (fragrância/tipo de pele) e de cores **não se perde** ao trocar filtro (na referência o `select` volta para a primeira opção ao redesenhar a grade).
- **RF-12** — Dados salvos inválidos/corrompidos/de versão antiga no `localStorage` (JSON quebrado, formato inesperado, kit inexistente, quantidade não inteira ou < 1) são validados com Zod e **descartados item a item** sem quebrar a página nem gerar `NaN`. Também é descartada a linha cuja opção salva não existe mais no catálogo atual (cor fora da paleta daquela opção, valor de `select` fora da lista), a linha sem alguma cor obrigatória do kit e a linha com opção que o kit não tem. Quantidade inteira > 99 é **limitada a 99**. Linhas duplicadas (mesmo kit + mesmas opções) são **somadas** numa só, limitada a 99. Linha de kit com `select` salva sem esse valor também é descartada. Assim nenhuma linha restaurada fura a regra do RF-06.
- **RF-13** — Sheets (seletor de cores e pedido) acessíveis: `role="dialog"` com nome acessível, foco preso dentro enquanto aberto, fecham com `Esc`, clique no fundo e botão "×" (com `aria-label="Fechar"`), devolvem o foco ao acionador e travam o scroll do fundo.
- **RF-14** — Com o pedido vazio, "Enviar pedido pelo WhatsApp" e "Copiar texto do pedido" ficam realmente desabilitados (não ativáveis por teclado nem leitores de tela; na referência o link só perdia o clique do mouse).
- **RF-15** — Avisos (toast): um aviso novo não é apagado pelo temporizador do anterior; região `aria-live="polite"`. Avisos disparados com um sheet aberto (ex.: "Texto copiado ✓") aparecem **por cima** do fundo escuro e do sheet, numa região `aria-live` que não está sob `aria-hidden`.
- **RF-16** — Filtros expõem estado (`aria-pressed`); toda imagem tem `alt` (decorativas com `alt=""`); todos os controles alcançáveis por teclado com foco visível; amostras de cor do seletor expõem o estado selecionado (`aria-pressed`); cada `select` de fragrância/tipo de pele tem nome acessível ligado ao rótulo visível (`label` com `htmlFor`) — na referência o `label` não era associado; os botões "−" e "+" de cada linha do pedido têm nome acessível com o kit ("Diminuir {kit}" / "Aumentar {kit}").
- **RF-17** — Quantidade por linha limitada a 99 (o "+" desabilita no limite) — evita mensagem absurda e URL do `wa.me` gigante. Adicionar pelo card um kit cuja linha já está em 99 não altera o pedido e avisa "Limite de 99 unidades por item" (nunca "Adicionado ao pedido ✓").
- **RF-18** — Telefone exibido na caixa de contato é derivado dos dígitos de `WHATSAPP_PHONE` (não dígitos são removidos antes) (formato `(27) 99513-0758` para número BR; fora do padrão BR mostra `+{dígitos}`), e o link "Chamar no WhatsApp" usa o mesmo número com a mensagem "Olá, Laís! Vi o catálogo Natal Rosa e gostaria de ajuda para escolher um presente." — sem divergência possível entre o número exibido e o do link. Links externos com `rel="noopener noreferrer"`.
- **RF-19** — SEO/metadata (a página é enviada por link no WhatsApp — a prévia importa): `<title>` exatamente `Catálogo Natal Rosa · Experiência Laís` (via `title.absolute`: sem o sufixo do template da landing e sem o "(Copy)" da referência); `description` = "Presentes Mary Kay escolhidos com carinho. Monte seu pedido e envie direto pelo WhatsApp."; canonical `/catalogo`; Open Graph próprio e completo: `og:title` = título, `og:description` = descrição, `og:url` terminando em `/catalogo`, `og:site_name` = "Experiência Laís", `og:locale` = `pt_BR`, `og:type` = `website`, e `og:image` = a foto de capa do catálogo (não a imagem genérica da landing), com `alt`; `twitter:card` = `summary_large_image`. `/catalogo` entra no `sitemap.xml`. Imagens via `next/image` com dimensões (sem layout shift); capa pré-carregada (prop `preload` — `priority` está obsoleto no Next 16), demais lazy. `prefers-reduced-motion` respeitado.

## Critérios de Aceite

- [ ] (RF-01) `next build` lista `/catalogo` como rota estática; `GET /catalogo` responde 200 sem cookie de sessão e sem a API no ar.
- [ ] (RF-03 — conteúdo idêntico, executado pela QA com Playwright) Com os filtros "Todos"/"Tudo", extrair de **cada card** da referência (`file://…/pagina-catalogo-referencia/index.html`) e da página nova: nome, lista de itens, preço "por", preço "de", texto "economize", etiqueta, nota, rótulo e opções do `select`, rótulos dos botões "Escolher: …"; e de **cada seção do guia de cores**: título, subtítulo, nome e acabamento de cada amostra. As duas extrações devem ser **iguais**, na mesma ordem (normalizando NBSP para espaço e espaços repetidos). Idem para os textos de hero (exceto o `small` "NATAL ROSA", coberto pelo RF-21c), "sobre", passos de "Como encomendar" e rodapé, e para as paletas mostradas em cada seletor de cores.
- [ ] (RF-02) Em 375px e em 1280px, screenshots de página inteira da referência (`file://`) e da página nova mostram as mesmas seções na mesma ordem; e as medidas computadas dos elementos-chave coincidem com as da referência (tolerância de 1px): primeira família de `font-family` (ex.: `Cardo`, ignorando fallbacks), `font-size`, `font-weight` e `color` do `h1` do hero, do `h2` das seções e do `h3` do card; primeira família, `font-size` e `line-height` do texto do corpo (`p` do hero e `li` do card); `line-height` de `h2`/`h3`; altura (`getBoundingClientRect().height`) de cada seção com tolerância de 3%; cor de fundo do `body`, do hero e do botão "Adicionar ao pedido"; `border-radius` e `border` do card; `padding` e `font-size` dos chips; largura das colunas da grade em 1280px.
- [ ] (RF-03) Teste de unidade garante: 23 kits, ids únicos, todo preço inteiro > 0 com "de" > "por", toda imagem referenciada existe em `public/`, contagem de cada lista de cores.
- [ ] (RF-04) Teste de unidade cobre as 4 faixas (incluindo os limites exatos 10000 e 15000 centavos), cada categoria, combinação E e resultado vazio.
- [ ] (RF-05, RF-11) No navegador: escolher fragrância "Lavanda & Coco" e uma cor, trocar de filtro e voltar — ambas as escolhas continuam.
- [ ] (RF-02, RF-13, RF-21d) Com cada sheet aberto (seletor de cores e pedido), em 375px e em 1280px, comparando com a referência: primeira família do título (`Cardo`) e do texto (`Poppins`), `color`, cor de fundo, `border-top`, `border-radius`, `max-width` 520px e posição (colado na base abaixo de 700px; centralizado a partir de 700px); `max-height` do sheet novo = 88% da altura dinâmica da viewport.
- [ ] (RF-20) No navegador: abrir o seletor de "Cor do batom", marcar uma cor e fechar com "×" → o card continua "Escolher: Cor do batom"; reabrir, marcar e "Confirmar" → o card mostra o nome da cor e a amostra, e o nome acessível do botão é "Cor do batom: {cor}"; reabrir → a cor aplicada vem com `aria-pressed="true"`.
- [ ] (RF-06) Teste de unidade: adicionar sem cor obrigatória retorna a opção faltante e não altera o carrinho; mesma combinação soma quantidade; combinação diferente cria linha nova. No navegador: aviso "Escolha: Cor do batom" e contador inalterado.
- [ ] (RF-07) No navegador: "Limpar pedido" esvazia a lista, zera o contador e mostra "Seu pedido está vazio. Adicione um presente do catálogo.".
- [ ] (RF-07, RF-10) Teste de unidade dos totais: 3 × 3990 = 11970 (sem erro de float); economia = Σ(de − por) × quantidade; decremento de 1 remove a linha.
- [ ] (RF-08) Teste de unidade compara a mensagem com o texto esperado **caractere a caractere** para: 1 item sem opção; item com quantidade > 1; item com `select`; item com duas cores; brilho com acabamento. No navegador, o `href` do botão começa com `https://wa.me/{dígitos de WHATSAPP_PHONE}?text=` e decodifica para a mensagem; "Copiar texto do pedido" mostra o aviso "Texto copiado ✓" (ou o de falha, se o navegador negar a área de transferência) visível por cima do sheet.
- [ ] (RF-09, RF-12) Teste de unidade do parser de storage: JSON inválido → `[]`; item com kit inexistente/quantidade 0, negativa, fracionária, string → descartado e os válidos mantidos; cor fora da paleta da opção, valor de `select` fora da lista, cor obrigatória faltando ou opção que o kit não tem → linha descartada; quantidade 150 → 99; duas linhas iguais com 60 e 70 → uma linha com 99; duas linhas iguais com 2 e 3 → uma linha com 5. No navegador: recarregar mantém o pedido; com um script inicial que faz `localStorage.getItem`/`setItem` lançarem erro, a página carrega, adicionar ao pedido funciona e o contador atualiza, sem `pageerror` nem erro de console.
- [ ] (RF-13) No navegador: cada sheet aberto é um `role="dialog"` com nome acessível e botão "×" com `aria-label="Fechar"`; `Esc`, clique no fundo e "×" fecham, e o foco volta ao acionador; Tab não sai do sheet; fundo não rola.
- [ ] (RF-14) No navegador, com pedido vazio: os dois botões têm `disabled`/`aria-disabled` e não há `href` navegável.
- [ ] (RF-15) No navegador: dois avisos em sequência (< 1,7 s) — o segundo fica visível pelo tempo inteiro (≥ 1,5 s após ser disparado). Com o sheet do pedido aberto, o aviso de cópia está dentro de um elemento `aria-live="polite"` sem ancestral `aria-hidden="true"` e não fica coberto pelo fundo.
- [ ] (RF-16) Chips com `aria-pressed` correto; nenhum `<img>` sem `alt`; cada `select` é localizável pelo rótulo ("Fragrância"/"Tipo de pele"); botões da linha do pedido localizáveis por "Diminuir {kit}"/"Aumentar {kit}"; ao navegar por Tab, chip, botão "Adicionar ao pedido" e "Meu pedido" focados têm `outline` ou `box-shadow` de foco visível (estilo computado diferente do estado sem foco).
- [ ] (RF-17) Teste de unidade: incrementar em 99 mantém 99; adicionar o mesmo kit com a linha em 99 mantém 99 e sinaliza limite atingido (resultado distinto de "adicionado").
- [ ] (RF-18) Teste de unidade do formatador de telefone: `5527995130758` → `(27) 99513-0758`; `552733334444` → `(27) 3333-4444`; número não BR → `+{dígitos}`; entrada com `+`, espaços e hífens é limpa antes. No HTML do build: o texto do contato mostra o telefone formatado dos dígitos de `WHATSAPP_PHONE`; o link "Chamar no WhatsApp" tem `href` `https://wa.me/{mesmos dígitos}?text=` + a mensagem fixa codificada, `target="_blank"` e `rel="noopener noreferrer"`; o link do Instagram também tem `rel="noopener noreferrer"`.
- [ ] (RF-19) No HTML de `/catalogo` do build de produção: `<title>` é exatamente `Catálogo Natal Rosa · Experiência Laís`; `link rel=canonical` termina em `/catalogo`; existem `og:title`, `og:description`, `og:url` (termina em `/catalogo`), `og:site_name`, `og:locale`, `og:type` = `website`, `twitter:card` = `summary_large_image`, `og:image` e `og:image:alt` — e a URL de `og:image` é diferente da `og:image` de `/` e responde 200 com `image/*`; `sitemap.xml` contém `/catalogo`. A imagem de capa do hero é carregada com prioridade (sem `loading="lazy"`).
- [ ] (RF-21) No navegador: em 320px e em 375px `document.documentElement.scrollWidth <= innerWidth`; após clicar em "Ver os presentes", o topo do título "Qual presente combina?" fica abaixo da borda inferior da barra fixa; o texto do `small` do hero é "NATAL ROSA".
- [ ] `bun run lint`, `bun run typecheck`, `bun run test` e `bun run build` verdes.

## Ajustes pedidos pelo humano após o teste local (2026-12-03) — prevalecem sobre os RFs acima

- **RF-22** — O botão "Copiar texto do pedido" foi **removido** do sheet "Meu pedido" (altera RF-07, RF-08, RF-14 e RF-15 no que citam a cópia).
- **RF-23** — Ao adicionar um kit com sucesso, o sheet "Meu pedido" **abre sozinho**, deslizando da esquerda até o centro (300 ms; sem animação com `prefers-reduced-motion`), já com o item na lista — para a cliente entender que é ali que finaliza. O aviso "Adicionado ao pedido ✓" deixa de existir (altera RF-06); os avisos "Escolha: …" e de limite continuam e **não** abrem o sheet. Abrir pelo botão "Meu pedido" usa a mesma animação.
- **RF-24** — O sheet "Meu pedido" tem o botão "Continuar comprando" (logo abaixo de "Enviar pedido pelo WhatsApp"), que fecha o sheet e mantém o pedido — para quem não percebe que basta fechar para escolher mais kits.

## Fora de Escopo

- Catálogo alimentado pelos produtos do CRM (kits/preços editáveis pela consultora) — hoje o conteúdo é estático em `content/`, como no LP-05; evolução fica para o CRM-08 ou item próprio.
- Registrar o pedido no CRM (como lead/encomenda) — o pedido só vai pelo WhatsApp.
- Pagamento online, frete, cupom, controle de estoque.
- Campo de nome/observação da cliente (o WhatsApp já identifica quem envia).
- Link do catálogo a partir da landing (`/`) ou do CRM.
- Suíte E2E permanente (infra Playwright é o REL-01); a validação de navegador deste ciclo é por script Playwright avulso na fase de QA.
- Comportamento após a validade dos preços (o rodapé diz "válidos até 31/12/2026"): a página não bloqueia pedidos depois da data — decisão de conteúdo do humano.
- Tornar obrigatória a escolha do `select` (opção "Escolha…"): mantido o padrão da referência (primeira opção pré-selecionada); sugestão registrada no handoff.
- Remover `pagina-catalogo-referencia/` do repositório (decisão do humano após aprovar a página).

## Restrições Conhecidas

- **Contraste AA × "layout idêntico" (exceção consciente)**: a paleta da referência é mantida sem alteração por pedido explícito do humano ("exatamente o mesmo layout"). Alguns pares ficam abaixo do AA de `web.md` (branco sobre rosa `#CF4F5E` 4,26:1; branco sobre dourado `#C9A04A` 2,44:1; dourado escuro `#A8802F` sobre blush/rosa/branco entre 2,76 e 3,62:1; branco sobre verde `#25a05a` 3,36:1; rosa `#CF4F5E` sobre blush 3,95:1 e sobre rosa-claro 3,24:1). A exceção vale para **qualquer par de cores da paleta da referência**. **Não é achado de QA**: é exceção registrada no Decisions Log e levada ao humano no handoff, com a alternativa (escurecer 3 tons) para ele decidir. Os demais itens de acessibilidade de `web.md` valem integralmente.

- `.claude/rules/typescript/web.md`: Tailwind utility-first (sem CSS module), Server Components por padrão, `"use client"` só nas folhas interativas, `next/image`, mobile-first 375px, pt-BR.
- `WHATSAPP_PHONE` é lida em build time (SSG): trocar o número exige rebuild — igual à landing.
- Vitest roda em ambiente `node` e só `*.test.ts`: a lógica (carrinho, filtros, mensagem, storage, telefone) fica em módulos puros de `lib/` para ser testável; componentes são validados no navegador.
- Sem dependência nova: sheets com `@base-ui/react` (Dialog), já presente.

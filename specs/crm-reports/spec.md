---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: spec
status: approved
size: L
created: 2026-12-22
updated: 2026-12-22
---

# Spec: Área de Relatórios do CRM (MKT-02 — entrega 1 de 2)

## O Que

Uma área nova no CRM, **Relatórios** (`/crm/reports`), com três relatórios completos — **Produtos**, **Clientes** e **Vendas** — cada um com período livre (dia a dia), busca por nome, ordenação escolhível e paginação, mais uma linha de totais do conjunto filtrado. A home (`/crm`) continua enxuta: os cards "Mais vendidos" e "Melhores clientes" mantêm o top 5 e ganham o link "Ver tudo →" para o relatório correspondente, no mesmo período.

## Por Que

Hoje a consultora só enxerga os 5 primeiros produtos e clientes do período (`TOP_LIST_LIMIT = 5`), em granularidade de mês, sem busca nem ordenação. Ela pediu (2026-12-22) mais dados para analisar e decidir: o que repor, quais clientes priorizar, quanto lucra por produto. É o item **MKT-02** do roadmap ("relatório completo: lucro por produto, listas sem limite"). A exportação `.xlsx` é a entrega 2 (item próprio no roadmap) e reutilizará o contrato de filtros desta entrega.

## Definições

- **Escopo Vendido** (ADR-0026, invariante 10 de `04-domain-model.md`): vendas da consultora com `status <> 'canceled'` (abertas e concluídas) e `sold_at` dentro do período. **Todos** os relatórios usam esse escopo — é o mesmo dos números da home.
- **Período**: par de dias locais `from`/`to` (`yyyy-mm-dd`, **inclusivos**), interpretados em `APP_TIME_ZONE` (ADR-0018). Uma venda pertence ao período quando `sold_at ∈ [00:00 local de from, 00:00 local do dia seguinte a to)`.
- **Lucro estimado**: Σ `(unit_price_cents − cost_cents) × qty` pelos snapshots do item (ADR-0014). Pode ser negativo.
- **Margem**: `lucro ÷ vendido` do grupo, em pontos-base inteiros (`marginBps`, 10000 = 100%), arredondada para o inteiro mais próximo (meio ponto arredonda para longe do zero, inclusive em negativos: 0,5 → 1; −0,5 → −1); `null` quando o vendido do grupo é 0. Pode ser negativa.
- **Ticket médio**: `vendido ÷ nº de vendas`, em centavos inteiros, **truncado para baixo** (`floor`) — a mesma regra do ticket médio da home (`averageTicketCents` em `packages/shared/src/dashboard-metrics.ts`), para os dois números nunca divergirem em 1 centavo; `null` quando não há vendas.
- Dinheiro sempre em centavos inteiros; formatação só no front.

## Requisitos

### Contrato comum (API + shared)

- **RF-01** — Três endpoints autenticados (guard default-deny; identidade da consultora sai do token, nunca da query): `GET /reports/products`, `GET /reports/clients`, `GET /reports/sales`. Sem sessão válida ⇒ 401 no formato padrão de erro.
- **RF-02** — Query comum, validada por um schema Zod em `packages/shared` (reusado pela web): `from` e `to` (datas ISO `yyyy-mm-dd`, opcionais), `search` (opcional, aparado, 1–100 caracteres após aparar; vazio = ausente), `sort` (enum próprio de cada relatório), `order` (`asc` | `desc`), `page` e `perPage` (regras de `paginationQuerySchema`: default 20, máximo 100).
- **RF-03** — Validação do período: `from` e `to` devem estar entre `2015-01-01` (`SOLD_ON_MIN_DATE`) e o teto já usado pela listagem de vendas (`DATE_FILTER_MAX_DATE`); `from > to` ⇒ erro de validação com mensagem em pt-BR. Entrada inválida (formato, faixa, `sort`/`order` fora do enum, paginação fora do limite) ⇒ resposta de erro de validação padrão do projeto, sem expor internals.
- **RF-04** — Defaults do período na API: `from` ausente ⇒ `2015-01-01`; `to` ausente ⇒ o **maior entre hoje** (fuso da aplicação, relógio injetado no service) **e `from`** — assim `from` no futuro sem `to` resolve para o período de um dia `from..from` (vazio na prática), nunca para um período invertido. A resposta sempre devolve o período **resolvido** em `period: { from, to }`, com `period.from <= period.to` garantido.
- **RF-05** — Recorte de tempo conforme ADR-0018/0026: bounds UTC calculados em TypeScript (`periodBoundsUtc`) e passados ao SQL como instantes; nenhuma query usa `CURRENT_DATE`, `date_trunc(now())` ou `AT TIME ZONE`.
- **RF-06** — Toda resposta tem a forma `{ period, summary, data, page, perPage, total }`. `total` é o número de linhas do conjunto filtrado (todas as páginas). `summary` agrega o conjunto filtrado **inteiro** (período + busca), independentemente da página.
- **RF-07** — Ordenação determinística: além da coluna pedida, toda query tem desempate estável até uma chave única do grupo/linha, de modo que percorrer as páginas em sequência nunca repete nem omite linha (dados estáveis). `order` default = `desc`.
- **RF-08** — A busca é por substring, sem diferenciar maiúsculas/minúsculas (mas **diferencia acentos** — ver Restrições), e trata `%`, `_` e `\` do termo como caracteres **literais** (não como curinga).
- **RF-09** — Isolamento: nenhum relatório inclui dado de outra consultora.

### Relatório de Produtos — `GET /reports/products`

- **RF-10** — Uma linha por produto vendido no período, no escopo Vendido. Agrupamento idêntico ao do "Mais vendidos" da home: por `product_id`; item de produto excluído (`product_id` nulo) agrupa pelo snapshot do nome. Nome exibido = nome atual do produto quando existe, senão o snapshot.
- **RF-11** — Campos da linha: `productId` (uuid ou `null`), `name`, `qty` (unidades), `soldCents` (Σ `unit_price_cents × qty`), `profitCents`, `marginBps`.
- **RF-12** — `sort` ∈ `qty` (default) | `soldCents` | `profitCents` | `marginBps` | `name`. Linhas com `marginBps` nulo ficam por último em qualquer `order`.
- **RF-13** — `search` casa com o nome atual do produto **ou** com o snapshot do nome no item. Só contam nomes de itens **do próprio escopo Vendido do período** (um nome antigo que só aparece em vendas fora do período, canceladas ou de outra consultora não casa). A busca seleciona **o produto (grupo)**: a linha encontrada traz os totais completos do produto no período, mesmo que só parte dos seus itens tenha o nome buscado (ex.: produto renomeado).
- **RF-14** — `summary`: `productsCount` (= `total`), `qty`, `soldCents`, `profitCents`, `marginBps` (do conjunto filtrado).

### Relatório de Clientes — `GET /reports/clients`

- **RF-15** — Uma linha por cliente **cadastrada** com ao menos uma venda no escopo Vendido do período (venda sem cliente vinculada não gera linha). Nome = nome atual da cliente.
- **RF-16** — Campos da linha: `clientId`, `name`, `salesCount`, `soldCents` (Σ `total_cents`), `avgTicketCents`, `lastSoldAt` (instante ISO da venda mais recente **dentro do período**).
- **RF-17** — `sort` ∈ `soldCents` (default) | `salesCount` | `avgTicketCents` | `lastSoldAt` | `name`.
- **RF-18** — `search` casa com o nome atual da cliente.
- **RF-19** — `summary`: `clientsCount` (= `total`), `salesCount`, `soldCents`, `avgTicketCents` (do conjunto filtrado) e `unlinked: { salesCount, soldCents }` — as vendas do período **sem cliente vinculada**, calculadas só pelo período (ignoram `search`), para a consultora conseguir reconciliar o total com a home.
- **RF-20** — O contrato **não** devolve WhatsApp nem outro dado pessoal além do nome (minimização; o WhatsApp entra só na exportação — entrega 2).

### Relatório de Vendas — `GET /reports/sales`

- **RF-21** — Uma linha por venda do escopo Vendido no período.
- **RF-22** — Campos da linha: `saleId`, `soldAt` (instante ISO), `clientId` (uuid ou `null`), `clientName` (snapshot do nome gravado na venda — coluna `NOT NULL`, sempre presente, inclusive em venda sem cliente vinculada), `itemsQty` (Σ `qty` dos itens), `totalCents`, `profitCents`, `status` (`open` | `completed`).
- **RF-23** — `sort` ∈ `soldAt` (default) | `totalCents` | `profitCents` | `clientName`.
- **RF-24** — `search` casa com o nome da cliente gravado na venda (snapshot).
- **RF-25** — `summary`: `salesCount` (= `total`), `soldCents`, `profitCents`, `avgTicketCents`, `marginBps`.
- **RF-26** — Sem N+1: quantidade de itens e lucro por venda vêm por agregação na mesma consulta (ou número fixo de consultas por requisição), nunca uma consulta por linha.

### Reconciliação com a home (invariante)

- **RF-27** — Para o mesmo período e sem `search`: `summary.soldCents` e `summary.profitCents` do relatório de **Vendas** são iguais a `current.soldCents` e `current.profitCents` de `GET /dashboard/performance`; `summary.profitCents` e `summary.qty` do relatório de **Produtos** batem com o lucro do painel e com a soma das quantidades dos itens; `summary.soldCents + unlinked.soldCents` do relatório de **Clientes** é igual ao Vendido do painel; e o `summary.avgTicketCents` do relatório de **Vendas** é igual ao ticket médio que a home calcula para o mesmo período (`averageTicketCents` aplicado a `current.soldCents`/`current.soldCount`). Além disso, com o `sort` default em `desc`, as **5 primeiras linhas** dos relatórios de Produtos e de Clientes são, na mesma ordem, os itens de `topProducts` e `topClients` do painel — o que exige a mesma cadeia de desempate da home (Produtos: `qty` desc, `soldCents` desc, nome asc; Clientes: `soldCents` desc, `salesCount` desc, nome asc), seguida de uma chave única. O módulo `reports` **não cria cópia nova** da regra do escopo Vendido: importa o mesmo predicado usado por `metrics`/`topProducts`/`topClients` do painel, promovido a um módulo compartilhado. As cópias pré-existentes fora desse predicado (a série mensal do painel e o filtro `status=sold` da listagem de vendas) não são alteradas nesta entrega e ficam registradas em `known-issues.md`.

### Web — área `/crm/reports`

- **RF-28** — Rotas (Server Components, dados buscados no servidor, sob o layout autenticado do CRM e herdando `noindex`): `/crm/reports` (índice com três cartões — título, descrição de uma linha e link — para Produtos, Clientes e Vendas), `/crm/reports/products`, `/crm/reports/clients`, `/crm/reports/sales`.
- **RF-29** — Navegação: "Relatórios" entra na navegação **desktop** do CRM. Na barra inferior **mobile** não entra (ela já tem 7 itens e não comporta o oitavo em 375px); no celular o acesso é por um link "Relatórios" na home (RF-36) e pelos "Ver tudo →". O item fica ativo em qualquer rota `/crm/reports/*`. Com o oitavo item, o cabeçalho desktop não pode quebrar nem transbordar em nenhuma largura a partir de 768px (verificar em 768px e 1024px); se necessário, a navegação desktop fica mais compacta (ex.: sem ícones e/ou com menos padding), em qualquer faixa de largura em que isso for preciso; a saudação do cabeçalho deve continuar legível em 1024px e em desktop largo.
- **RF-30** — Estado na URL: `from`, `to`, `search`, `sort`, `order`, `page`. A leitura dos parâmetros **nunca lança**: valor inválido é descartado (tratado como ausente); `page` inválida vira 1. Resolução do período, nesta ordem: (1) **nenhum** de `from`/`to` válido ⇒ período padrão = **mês corrente** (dia 1 até hoje, fuso da aplicação); (2) só `from` válido ⇒ `to` = hoje; (3) só `to` válido ⇒ `from` = `2015-01-01`; (4) por fim, se `from > to`, os dois são trocados. A web sempre envia `from` e `to` explícitos à API.
- **RF-31** — Seletor de período feito só de elementos nativos (links e formulário GET; nenhum componente `"use client"` nem handler de JavaScript em `components/reports/`, nos `page.tsx` e nos `loading.tsx` da área de relatórios — a única exceção são os `error.tsx`, que o Next obriga a serem Client Components): atalhos em links — "Este mês", "Mês passado", "Este ano", "Últimos 12 meses", "Tudo" — e um formulário GET com "De"/"Até" (`<input type="date">` com `label`). Definição dos atalhos para um "hoje" `H` (exemplo `H = 2026-12-22`): **Este mês** = dia 1 do mês de H até H (`2026-12-01..2026-12-22`); **Mês passado** = primeiro ao último dia do mês anterior (`2026-11-01..2026-11-30`; em janeiro, dezembro do ano anterior); **Este ano** = 1º de janeiro do ano de H até H (`2026-01-01..2026-12-22`); **Últimos 12 meses** = janela móvel: dia seguinte à mesma data de um ano antes até H (`2025-12-23..2026-12-22`; para H = 29/02, a data de um ano antes é 28/02); **Tudo** = `2015-01-01` até H. O atalho cujo `from`/`to` é igual ao período ativo fica marcado (`aria-current`); se mais de um coincidir (ex.: em janeiro "Este mês" = "Este ano"), marca-se **só o primeiro** na ordem acima; se nenhum coincidir, nenhum é marcado (período personalizado). Trocar período, busca ou ordenação volta para a página 1 e preserva os demais filtros.
- **RF-32** — Busca (campo de texto com `label`, no mesmo formulário GET) e ordenação (`<select>` "Ordenar por" + direção) são campos nativos desse formulário GET; o estado resultante está inteiro na URL. Em telas `md+` os cabeçalhos das colunas ordenáveis também são links de ordenação, com `aria-sort` na coluna ativa: clicar numa coluna que não é a ativa aplica `desc` para colunas numéricas/de data e `asc` para colunas de texto (nome); clicar na coluna ativa inverte o sentido.
- **RF-33** — Apresentação mobile-first: em ~375px cada linha é um cartão empilhado (nome em destaque + métricas rotuladas), sem rolagem horizontal da página; em `md+` é uma tabela semântica que cabe na área de conteúdo do CRM sem rolagem horizontal da página em 768px e em desktop (se a tabela precisar de mais largura, a rolagem fica contida no contêiner da própria tabela). Acima da lista, os totais do `summary` em cartões de indicador. Abaixo, paginação "Anterior/Próxima" com "Página X de Y" e a contagem de resultados.
- **RF-34** — Formatação pt-BR: moeda `R$` via `Intl.NumberFormat('pt-BR')` a partir de centavos; margem como percentual com uma casa (`32,5%`; nulo ⇒ `—`); datas `dd/mm/aaaa` no fuso da aplicação; lucro/margem negativos visualmente distintos e com sinal.
- **RF-35** — Links de linha: produto ⇒ tela do produto (quando `productId` não é nulo; produto excluído aparece como texto com a indicação "excluído"); cliente ⇒ tela da cliente; venda ⇒ detalhe da venda. No relatório de Clientes, a nota "N vendas sem cliente vinculada (R$ X) não aparecem nesta lista" é exibida quando `unlinked.salesCount > 0`.
- **RF-36** — Home: os cards "Mais vendidos" e "Melhores clientes" continuam com 5 itens e ganham "Ver tudo →" apontando para `/crm/reports/products` e `/crm/reports/clients` com `from`/`to` iguais a `startDate`/`endDate` do período resolvido da home (o "Ver tudo →" aparece também quando a lista do card está vazia). Além disso, a home ganha um link "Relatórios" (para `/crm/reports`) em linha própria imediatamente acima do bloco Desempenho, renderizado **fora** do carregamento desse bloco (uma única ocorrência na página) — continua visível mesmo quando o bloco Desempenho falha ou ainda está carregando.
- **RF-37** — Estados obrigatórios em cada relatório: carregando (skeleton via `loading.tsx`), vazio — decidido por `total === 0`, nunca por `data` vazia — sem filtro de busca (texto próprio de cada relatório: Produtos "Nenhum produto vendido neste período"; Clientes "Nenhuma cliente com compra neste período"; Vendas "Nenhuma venda neste período"; sempre com a ação "Registrar venda"), vazio com busca ("Nenhum resultado para …" + "Limpar busca"). Nos estados vazios os filtros continuam visíveis e os cartões de totais **não** são exibidos; no relatório de Clientes, a nota de vendas sem cliente vinculada (RF-35) **é** exibida também no estado vazio quando `unlinked.salesCount > 0` — de modo que a tela nunca afirma que não houve venda quando houve. Demais estados: página além do fim (`total > 0` e `page` maior que a última página ⇒ redireciona para a última página, preservando os filtros), erro (`error.tsx` com "Tentar novamente"). Falha da API nunca mostra stack/internals.
- **RF-38** — O navegador não fala com a API: as chamadas saem do servidor Next com o token do cookie de sessão; sem cookie ⇒ redireciona para `/login`. Resposta da API validada por schema Zod de `packages/shared` no client tipado.
- **RF-39** — Acessibilidade mínima: todo input com `label`, alvos de toque ≥ 44px no mobile, contraste AA, navegável por teclado, tabela com `<th scope>`.

## Critérios de Aceite

- [ ] (RF-01) Cada um dos três endpoints responde 401 sem token e 200 com sessão válida.
- [ ] (RF-02, RF-03) Testes de schema: aceita query vazia (defaults `order=desc`, `page=1`, `perPage=20`, `sort` default de cada relatório); rejeita data mal formatada, `from` < 2015-01-01, `from > to`, `sort` de outro relatório, `perPage=101`, `search` com 101 caracteres; `search` só com espaços vira ausente. Via HTTP, entrada inválida devolve o erro de validação padrão com mensagem pt-BR.
- [ ] (RF-04) Com relógio fixo, `from` no futuro e sem `to` ⇒ 200 com `period.from = period.to = from` e lista vazia (nunca período invertido); `to` informado menor que `from` ⇒ erro de validação.
- [ ] (RF-04) Sem `from`/`to`, a resposta traz `period.from = "2015-01-01"` e `period.to =` hoje local do relógio injetado (teste com relógio fixo às 23:30 de São Paulo, quando já é o dia seguinte em UTC).
- [ ] (RF-05) Integração com Postgres em UTC: venda com `sold_at` = 23:30 local do último dia do período **entra**; venda às 00:10 local do dia seguinte **não entra**; venda às 00:10 local do primeiro dia **entra**.
- [ ] (RF-06) Com mais linhas que `perPage`, `total` e `summary` refletem o conjunto inteiro, e `data.length ≤ perPage`.
- [ ] (RF-07) Com linhas empatadas na coluna de ordenação, a união das páginas 1..N (perPage pequeno) contém cada linha exatamente uma vez, nos dois sentidos de `order`.
- [ ] (RF-08) `search=100%` casa só com nome que contém literalmente "100%"; `search=_` não casa com todos; a busca ignora caixa.
- [ ] (RF-09) Vendas de outra consultora não aparecem em nenhum relatório nem nos `summary`.
- [ ] (RF-10, RF-11) Produto vendido em duas vendas e renomeado depois aparece em **uma** linha com o nome atual e `qty`/`soldCents`/`profitCents` somados; produto excluído aparece com `productId: null` e o nome do snapshot; venda cancelada não conta.
- [ ] (RF-11) Item vendido abaixo do custo produz `profitCents` e `marginBps` negativos; grupo com `soldCents = 0` devolve `marginBps: null`; arredondamento de `marginBps` conferido com caso de valor fracionário.
- [ ] (RF-12) Cada valor de `sort` ordena corretamente em `asc` e `desc`; `marginBps` nulo fica por último nos dois sentidos.
- [ ] (RF-13) Busca pelo nome antigo (snapshot) de um produto renomeado encontra a linha; busca pelo nome atual também; nos dois casos `qty`/`soldCents`/`profitCents` são os totais completos do produto no período (itens vendidos antes e depois da renomeação).
- [ ] (RF-14, RF-19, RF-25) Os `summary` conferem com a soma manual das linhas do cenário (incluindo média e margem); com zero linhas, somas = 0 e `avgTicketCents`/`marginBps` = `null`.
- [ ] (RF-16, RF-22) `lastSoldAt` e `soldAt` chegam como instante ISO 8601 UTC (formato `aaaa-mm-ddThh:mm:ss.sssZ`), assertado na integração HTTP.
- [ ] (RF-13) Nome antigo que só existe em item de venda **fora** do período (ou cancelada) não faz o produto aparecer na busca.
- [ ] (RF-15, RF-16) Cliente com 3 vendas no período e 1 fora devolve `salesCount = 3`, `soldCents` das 3, `avgTicketCents` truncado (`floor`, caso de divisão não exata) e `lastSoldAt` da mais recente **do período**; venda sem cliente não gera linha.
- [ ] (RF-17, RF-18) Cada `sort` do relatório de clientes ordena certo nos dois sentidos; `search` filtra por nome atual.
- [ ] (RF-19) `unlinked` soma as vendas sem cliente do período e não muda quando `search` é informado.
- [ ] (RF-20) A resposta de `/reports/clients` não contém a chave `whatsapp` (nem outro dado pessoal além de `name`).
- [ ] (RF-21, RF-22) Venda aberta e venda concluída aparecem com o `status` certo; cancelada não aparece; `itemsQty` e `profitCents` conferem com os itens; venda sem cliente devolve `clientId: null`.
- [ ] (RF-23, RF-24) Cada `sort` do relatório de vendas ordena certo nos dois sentidos; `search` filtra pelo snapshot do nome.
- [ ] (RF-26) Revisão do código confirma consulta agregada (sem laço de consultas por linha).
- [ ] (RF-27, RF-36) Com empates (vários produtos com a mesma quantidade; clientes com o mesmo total), as 5 primeiras linhas de `/reports/products` e `/reports/clients` no sort default são iguais, em ordem, a `topProducts`/`topClients` de `/dashboard/performance` no mesmo período; `summary.avgTicketCents` de `/reports/sales` é igual a `averageTicketCents(current.soldCents, current.soldCount)` num caso em que a divisão não é exata.
- [ ] (RF-27) Teste de integração monta um cenário misto (abertas, concluídas, canceladas, com e sem cliente, produto excluído, venda no prejuízo) e assere as igualdades com `GET /dashboard/performance` do mesmo período; `reports` e as funções `metrics`/`topProducts`/`topClients` do painel importam o mesmo predicado de um módulo compartilhado (revisão de código); as cópias remanescentes estão registradas em `known-issues.md`.
- [ ] (RF-28, RF-38) As quatro rotas renderizam autenticadas; sem cookie de sessão redirecionam para `/login` (verificação de runtime).
- [ ] (RF-29) Teste unitário de navegação: "Relatórios" presente na lista desktop, ausente na mobile, ativo para `/crm/reports/products`; os 7 itens atuais da barra mobile permanecem inalterados. Verificação de runtime: cabeçalho desktop sem quebra/transbordo em 768px e 1024px.
- [ ] (RF-30) Testes unitários do parser de URL: valores inválidos são descartados sem lançar; os quatro passos de resolução do período (nenhum ⇒ mês corrente; só `from` ⇒ até hoje; só `to` ⇒ desde 2015-01-01; `from > to` ⇒ troca, inclusive `from` futuro sem `to`) com relógio fixo; parâmetro repetido (array) não quebra.
- [ ] (RF-31, RF-32) Testes unitários do construtor de links: cada atalho gera o `from`/`to` da tabela de RF-31 para `H = 2026-12-22`, mais os casos "Mês passado" em janeiro, "Últimos 12 meses" com `H = 2028-02-29` e a precedência de marcação em janeiro ("Este mês" vence "Este ano"); trocar filtro zera `page` e preserva os demais (a URL gerada contém todo o estado); o atalho ativo é identificado; link de cabeçalho inverte `order` quando a coluna já é a ativa e aplica o sentido inicial certo (texto ⇒ `asc`, número/data ⇒ `desc`) quando não é.
- [ ] (RF-31, RF-32) Revisão de código + HTML servido: nenhuma diretiva `"use client"` em `components/reports/` nem nos `page.tsx`/`loading.tsx` de `/crm/reports/**` (os `error.tsx` são a exceção obrigatória do Next); atalhos e cabeçalhos são `<a href>`; busca/ordenação/datas estão num `<form method="GET">`; submeter o formulário (ou seguir um link) produz a URL esperada. (Não se exige operação com JavaScript desligado no navegador: o `loading.tsx` usa streaming do React, cuja revelação do conteúdo depende de script.)
- [ ] (RF-33, RF-39) Verificação de runtime em 375px: sem rolagem horizontal, cartões empilhados, alvos ≥ 44px; em desktop, tabela com cabeçalhos ordenáveis.
- [ ] (RF-34) Testes unitários de formatação: margem (`3250 → "32,5%"`, negativo, nulo ⇒ "—"), moeda negativa, data no fuso da aplicação para um instante que cruza o dia em UTC.
- [ ] (RF-35) Produto excluído renderiza sem link; nota de vendas sem cliente aparece só quando `unlinked.salesCount > 0` (helper puro testado).
- [ ] (RF-36) Teste unitário do helper de link: período resolvido da home ⇒ `href` do relatório com `from`/`to` corretos; verificação de runtime de que o clique leva ao relatório com os mesmos números do topo.
- [ ] (RF-37, RF-35) Clientes: período só com vendas sem cliente vinculada ⇒ a API devolve `total = 0` e `unlinked.salesCount > 0` (integração); o texto do vazio é "Nenhuma cliente com compra neste período" e o helper da nota devolve a nota (unidade); verificação de runtime da tela nesse cenário.
- [ ] (RF-37) Helper puro testado: `total = 0` sem busca ⇒ vazio do período; `total = 0` com busca ⇒ vazio de busca; `total > 0` com `page` além da última ⇒ alvo de redirecionamento = última página com os filtros preservados; `total > 0` na faixa ⇒ conteúdo.
- [ ] (RF-37) Verificação de runtime dos estados vazio (com e sem busca) e erro (API fora do ar ⇒ tela de erro com retry, sem stack).
- [ ] `bun run lint`, `bun run typecheck`, `bun run test` e o build da web verdes.

## Fora de Escopo

- **Exportação `.xlsx`** — entrega 2 (novo item do roadmap, MKT-05). Decisões já tomadas pelo humano em 2026-12-22 e que valem lá: formato `.xlsx` (não `.xlsm`); a exportação de clientes pode incluir o WhatsApp.
- **Filtro por categoria de produto** — o cadastro de produto **não tem** categoria hoje (`products` não tem essa coluna). Vira item próprio no roadmap (cadastro de categoria + filtro nos relatórios); não é resolvido em silêncio aqui.
- Relatório "A receber"/cobranças (a listagem de cobranças já tem filtros próprios).
- Gráficos nos relatórios, comparação com período anterior e salvar filtros favoritos.
- Filtros por status/forma de pagamento no relatório de Vendas (a tela `/crm/sales` já os tem).
- Mudanças nos números ou no layout do restante da home, e no `GET /dashboard/performance`.
- E2E automatizado (infra Playwright não existe — REL-01; relatórios não são fluxo crítico listado).

## Restrições Conhecidas

- Sem migração de banco e sem dependência nova. Índice existente `sales_consultant_sold_at_idx (consultant_id, sold_at)` atende o recorte.
- Consultora única hoje, mas toda query filtra por `consultant_id` (não assumir usuária única).
- Lucro de itens anteriores ao snapshot de custo tem custo 0 (known-issue herdado do ADR-0014) — os relatórios herdam essa limitação.
- Nome de cliente é dado pessoal: não pode aparecer em log (security.md).
- A busca diferencia acentos ("Jose" não encontra "José"), como as demais buscas do CRM hoje; busca insensível a acento exigiria extensão `unaccent`/coluna normalizada e fica fora desta entrega.
- A ordenação por nome (`sort=name`/`clientName`) segue a collation padrão do banco; a posição de nomes com acento/maiúsculas mistas pode não ser a do alfabeto pt-BR (ex.: "Água" depois de "Zinco"). Aceito nesta entrega; os testes de ordenação por nome usam nomes ASCII de mesma caixa.
- Borda do dia em datas anteriores a 2019 que caem no **início** do horário de verão: `appLocalDateTimeToUtc` tem o desvio já registrado em `known-issues.md` (meia-noite inexistente) — um `from` exatamente nesse dia pode incluir até uma hora da véspera. Impacto prático nulo para vendas retroativas (gravadas ao meio-dia local, ADR-0025); a limitação é herdada, declarada aqui e anotada no known-issue na graduação.
- A busca coloca o termo digitado (que pode ser um nome de cliente) na query string, como a listagem `/crm/clients` já faz. Links **gerados a partir de dados** continuam usando só IDs (nunca nome/telefone), e nenhum log grava a query.
- `order` default da API é `desc` para qualquer `sort`, inclusive nome (Z→A); a web é quem aplica `asc` como sentido inicial das colunas de texto (RF-32).
- Sem jsdom no projeto: critérios de UI são cobertos por helpers puros testados + verificação de runtime (lesson 2026-09-19).

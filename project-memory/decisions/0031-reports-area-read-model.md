# ADR-0031 — Área de Relatórios: read-model próprio, período por dia e escopo Vendido

- **Status**: Aceito
- **Data**: 2026-12-22
- **Estende**: [ADR-0026](./0026-sold-revenue-and-daily-hub-home.md) (a home continua sendo a central do dia; os relatórios são a leitura completa dos mesmos números) e [ADR-0014](./0014-cost-snapshot-estimated-profit.md) (lucro por snapshot de custo)

## Contexto

A home mostrava só os 5 primeiros produtos e clientes do período, por mês, sem busca nem ordenação. A consultora pediu (2026-12-22) mais dados para analisar e decidir, com filtros e, depois, exportação em planilha. O humano decidiu criar uma **área nova** em vez de inchar a home, com três indicadores iniciais (Produtos, Clientes, Vendas), e dividir o MKT-02 em duas entregas: relatórios (esta) e exportação `.xlsx` (MKT-05).

## Decisão

1. **Módulo `reports` na API**, read-model cross-tabela por SQL próprio (`GET /reports/products`, `/reports/clients`, `/reports/sales`), sem injetar services de outros módulos — mesmo racional do painel. Página e totais saem da mesma transação read-only `repeatable read`.
2. **Todos os relatórios usam o escopo Vendido** (não canceladas, `sold_at` no período). O predicado `soldScopeConditions` foi promovido a `apps/api/src/db/derived-expressions.ts` e é compartilhado com `metrics`/`topProducts`/`topClients` do painel. Um teste de integração prova a reconciliação: totais, ticket médio e as 5 primeiras linhas dos relatórios são iguais aos números da home no mesmo período.
3. **Contrato de período por dia**: `from`/`to` (`yyyy-mm-dd`, inclusivos, em `APP_TIME_ZONE`), em `packages/shared/src/reports.ts`. API sem período = tudo até hoje (`to` ausente = max(hoje, `from`)); a web abre no mês corrente e sempre envia o período explícito. Os atalhos ("Este mês", "Últimos 12 meses"…) são só links calculados na web. Esse contrato de filtros (período + busca + ordenação) é o que a exportação vai reutilizar.
4. **Resposta uniforme** `{ period, summary, data, page, perPage, total }`: o `summary` agrega o conjunto filtrado inteiro. Margem em pontos-base inteiros (`ROUND`), ticket médio por `floor` (igual à home), ambos calculados no SQL para permitir ordenar no banco; ordenação por mapa fechado com desempate até chave única.
5. **Minimização**: o relatório de clientes devolve só o nome; vendas sem cliente vinculada aparecem como `unlinked` no resumo, para reconciliar com a home. O WhatsApp entra apenas na exportação (decisão do humano para o MKT-05).
6. **Web**: rotas `/crm/reports/*` (convenção em inglês; rótulo "Relatórios"), tudo Server Component com estado na URL, links e formulário GET nativos. "Relatórios" entra só na navegação desktop — a barra inferior mobile não comporta o oitavo item; no celular o acesso é pela home. A navegação desktop ficou sem ícones para caber.
7. **Links de filtro dos relatórios são `<a href>`, não `next/link`**: no Next 16.2.10, navegações que só mudam a query string falhavam em parte dos cliques (medido: 11–15 em ~100; 0 com `<a>`). Custo aceito: cada filtro recarrega a página inteira.
8. **Guard do CRM distingue sessão inválida de API indisponível** (emenda o item do guard web do [ADR-0012](./0012-session-auth-strategy.md)): `fetchSession` devolve `unauthenticated` só para 401 — aí o layout do CRM redireciona para `/login`, como antes — e `unavailable` para falha de rede, 5xx ou resposta fora do contrato — aí o layout lança `SessionUnavailableError`, capturado por `apps/web/src/app/error.tsx` (tela de erro com "Tentar novamente", sem shell do CRM). Motivo: com links `<a href>` (item 7) cada filtro recarrega o layout, e tratar indisponibilidade como sessão inválida jogava a consultora logada para o login. Indisponibilidade nunca concede acesso: o shell não é montado e cada endpoint de dados continua validando o token.

## Alternativas consideradas

- **Expandir a home com filtros e listas longas**: rejeitada pelo humano — a home é a central do dia (ADR-0026) e é usada no celular.
- **Reusar o contrato de período do painel (por mês)**: rejeitada — não cobre datas livres e carrega comparação/meta que relatório não usa.
- **Filtro por categoria de produto**: inviável agora — `products` não tem categoria. Virou o item MKT-06.
- **Unificar também a série mensal do painel e o `status=sold` da listagem de vendas no mesmo predicado**: adiada — SQL cru já coberto por invariantes e fronteira de outro módulo; registrada em `known-issues.md`.
- **Manter `next/link` e investigar a causa raiz do clique perdido**: adiada — a causa não foi isolada; `<a href>` resolve com custo pequeno. Reavaliar a cada atualização do Next.

## Consequências

- A consultora tem listas completas, pesquisáveis e ordenáveis, sempre batendo com a home.
- A exportação (MKT-05) fica reduzida a "serializar o que o service já devolve" + lib de planilha (ADR próprio).
- Busca e ordenação por nome seguem a collation do banco (sensível a acento); busca insensível a acento exigiria `unaccent`/coluna normalizada.
- Os `error.tsx` dos relatórios usam `unstable_retry()` (API instável do Next) porque `reset()` não rebusca dados de Server Component — conferir a cada atualização do Next.

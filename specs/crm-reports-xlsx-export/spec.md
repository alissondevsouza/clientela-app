---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: spec
status: approved
size: L
created: 2026-12-22
updated: 2026-12-22
---

# Spec: Exportação `.xlsx` dos relatórios do CRM (MKT-05 — entrega 2 do MKT-02)

## O Que

Cada relatório de `/crm/reports` (Produtos, Clientes, Vendas) ganha o botão **"Exportar planilha"**, que baixa um arquivo `.xlsx` com **todas as linhas** do conjunto filtrado na tela (período, busca e ordenação aplicados) — não só a página visível. O arquivo abre no Excel, no Google Planilhas e no celular, com valores em reais e datas já formatados.

## Por Que

A consultora pediu (2026-12-22) poder levar os indicadores para uma planilha, escolhendo período e o que exportar, para analisar e planejar. É o item **MKT-05** do roadmap, segunda entrega do MKT-02; reutiliza o contrato de filtros e o módulo `reports` (ADR-0031). "Escolher o período" = os filtros da própria tela; "o que exportar" = qual relatório (um botão em cada um).

Decisões do humano já registradas: formato `.xlsx` (não `.xlsm`); a exportação de clientes **pode** incluir o WhatsApp; trabalho na mesma branch `feature/crm-reports`.

## Definições

- **Conjunto filtrado**: as linhas que o relatório correspondente devolveria, somadas todas as páginas, para os mesmos `from`/`to`/`search`/`sort`/`order` — mesmo escopo Vendido, mesma ordenação e mesmos desempates (ADR-0031).
- **Limite de exportação**: no máximo **10.000 linhas** por arquivo.
- **Dia local**: o dia em `APP_TIME_ZONE` (ADR-0018).

## Requisitos

### API

- **RF-01** — Três endpoints autenticados (guard default-deny; consultora identificada pelo token): `GET /reports/products/export`, `GET /reports/clients/export`, `GET /reports/sales/export`. Sem sessão válida ⇒ 401 no formato padrão de erro (JSON).
- **RF-02** — Query: `from`, `to`, `search`, `sort`, `order`, com **exatamente** as mesmas regras, defaults e mensagens dos endpoints de relatório correspondentes (mesmo schema-base em `packages/shared`, sem `page`/`perPage`). Parâmetros `page`/`perPage`, se enviados, são ignorados. Entrada inválida ⇒ erro de validação padrão (JSON, pt-BR). O período é resolvido como nos relatórios (RF-04 de `specs/crm-reports`).
- **RF-03** — Sucesso ⇒ `200` com corpo binário `.xlsx` válido e cabeçalhos: `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`; `Content-Disposition: attachment; filename="<nome>"`; `Cache-Control: no-store`.
- **RF-04** — Nome do arquivo: `relatorio-<produtos|clientes|vendas>_<from>_a_<to>.xlsx`, com o período **resolvido** em `aaaa-mm-dd` (ex.: `relatorio-produtos_2026-12-01_a_2026-12-22.xlsx`). O nome contém só caracteres ASCII `[a-z0-9_.-]` e **nunca** o termo de busca nem outro dado pessoal.
- **RF-05** — O arquivo contém todas as linhas do conjunto filtrado, na mesma ordem do relatório. Com mais linhas que uma página do relatório (ex.: 25 linhas, página de 20), o arquivo traz as 25.
- **RF-06** — Limite: se o conjunto filtrado tiver mais de 10.000 linhas, a API **não** gera arquivo e responde `422` no formato padrão de erro, com código próprio e mensagem acionável em pt-BR (ex.: "A exportação teria 12.345 linhas; o limite é 10.000. Reduza o período ou refine a busca."). Nunca exporta um arquivo truncado em silêncio. A contagem e as linhas vêm do mesmo snapshot de leitura.
- **RF-07** — Estrutura comum da planilha: duas abas. **Aba 1** (nome = "Produtos" | "Clientes" | "Vendas"): linha 1 com os cabeçalhos das colunas em negrito; da linha 2 em diante, uma linha por registro, sem linhas de título, de total ou mescladas (tabela pronta para filtro/tabela dinâmica). Todas as colunas das duas abas têm **largura explícita**, suficiente para o cabeçalho e para o conteúdo típico (valores em `R$`, datas `dd/mm/aaaa`, nomes), de modo que nenhuma célula numérica ou de data apareça como `########` ao abrir o arquivo. **Aba 2** ("Resumo"): uma linha por informação, no formato rótulo (coluna A) / valor (coluna B), com: relatório, período (`dd/mm/aaaa a dd/mm/aaaa`), busca aplicada (ou "—"), ordenação aplicada (rótulo da coluna + "crescente"/"decrescente"), os totais do `summary` do relatório e a data/hora da geração no fuso da aplicação.
- **RF-08** — Tipos das células (não texto disfarçado): valores monetários são **números em reais** (centavos ÷ 100) com formato de moeda `R$` e duas casas; quantidades e contagens são números inteiros; margem é número percentual com uma casa; margem e ticket médio **nulos** (grupo sem venda, conjunto vazio) ⇒ célula vazia, tanto na aba de dados quanto no Resumo; datas são células de data com formato `dd/mm/aaaa` mostrando o **dia local** da venda; nomes, situação e WhatsApp são texto.
- **RF-09** — Colunas da aba 1, nesta ordem:
  - **Produtos**: Produto · Quantidade · Vendido · Lucro estimado · Margem. Produto excluído aparece com o nome do snapshot seguido de " (excluído)".
  - **Clientes**: Cliente · WhatsApp · Compras · Total · Ticket médio · Última compra.
  - **Vendas**: Data · Cliente · Itens · Total · Lucro estimado · Situação ("Em aberto" | "Concluída").
- **RF-10** — Aba "Resumo", totais por relatório: Produtos — produtos, unidades, vendido, lucro estimado, margem; Clientes — clientes, compras, total, ticket médio, e duas linhas próprias: "Vendas sem cliente vinculada (todo o período)" (quantidade) e "Valor sem cliente vinculada (todo o período)" (valor) — o rótulo deixa claro que esses dois números ignoram a busca; Vendas — vendas, vendido, lucro estimado, ticket médio, margem. Os valores são os mesmos do `summary` do endpoint de relatório para os mesmos filtros (somas em zero quando zero; ticket médio e margem nulos ⇒ célula vazia).
- **RF-11** — WhatsApp (só no relatório de Clientes): o valor cadastrado da cliente, como **texto** (preserva zeros e não vira notação científica). O contrato JSON `GET /reports/clients` **não muda** (continua sem WhatsApp).
- **RF-12** — Segurança de conteúdo: todo valor de texto vindo do banco (nomes, WhatsApp, busca) é gravado como célula de **texto literal**, nunca como fórmula — um nome como `=1+1` ou `+55...` aparece na planilha exatamente assim e não é avaliado; nenhuma célula do arquivo é do tipo fórmula. Única ressalva: caracteres que não pertencem ao conjunto `Char` do XML 1.0 (controles `\u0000`–`\u0008`, `\u000B`, `\u000C`, `\u000E`–`\u001F`, `\uFFFE`, `\uFFFF` e surrogates sem par) são removidos do texto, e o arquivo continua válido. Sequências no padrão de escape do formato (`_xHHHH_`, ex.: `_x0041_`) são neutralizadas pelo gerador para aparecerem literalmente.
- **RF-13** — Conjunto vazio (zero linhas) ⇒ `200` com arquivo válido contendo só os cabeçalhos na aba 1 e o Resumo com as somas em zero e ticket médio/margem vazios.
- **RF-14** — Isolamento e privacidade: nenhuma linha de outra consultora; nenhum log da aplicação registra nome, WhatsApp, termo de busca ou conteúdo da planilha (logar no máximo o identificador da consultora, o relatório e a quantidade de linhas).
- **RF-15** — Camadas: a geração do arquivo é uma função pura (dados ⇒ bytes) sem conhecer HTTP; a rota só valida, delega e define cabeçalhos. Sem N+1: número fixo de consultas por exportação.

### Web

- **RF-16** — Cada tela de relatório mostra o link-botão **"Exportar planilha"** (texto visível, alvo ≥ 44px no mobile) quando o estado é de conteúdo (`total > 0`); nos estados vazios o botão não aparece. O link aponta para a rota de download da própria web com os filtros atuais (`from`, `to`, `search`, `sort`, `order`; sem `page`).
- **RF-17** — Rotas de download na web (o navegador **não** fala com a API; o token não vai para o cliente): `GET /crm/reports/products/export`, `/crm/reports/clients/export`, `/crm/reports/sales/export`. Cada uma lê o cookie de sessão no servidor, saneia os parâmetros com as mesmas regras da tela (nunca lança; valor inválido cai no default — incluindo o período padrão "mês corrente" quando não há `from`/`to`; parâmetro **repetido** na URL é tratado como na tela, isto é, como lista/ausente, nunca "vale o último"), chama o endpoint de exportação da API com o token e devolve o corpo binário com `Content-Type`, `Content-Disposition` e `Cache-Control: no-store`.
- **RF-18** — Falhas na rota de download nunca mostram JSON cru, stack ou internals à consultora: sem cookie de sessão ou API respondendo 401 ⇒ redireciona para `/login`; limite excedido (422 do RF-06) ⇒ redireciona de volta para a tela do relatório, com os mesmos filtros, exibindo o aviso "A exportação passou do limite de 10.000 linhas. Reduza o período ou refine a busca."; falha **da exportação** (resposta 5xx ou inesperada do endpoint de exportação, falha de rede nessa chamada, ou falha ao ler o corpo) ⇒ redireciona de volta para a tela do relatório, com os mesmos filtros e o parâmetro de aviso de indisponibilidade. O que a consultora vê depende de a tela conseguir carregar: se só a exportação falhou, a tela do relatório aparece com o aviso "Não foi possível gerar a planilha agora. Tente novamente."; se a API inteira está fora do ar, a própria tela não carrega e vale a tela de erro já existente da aplicação, com "Tentar novamente" (ADR-0031 item 8) — em nenhum dos casos aparece JSON cru, stack ou internals. Esta entrega **não** altera o guard de sessão nem o tratamento de erro das páginas. O aviso usa `role="alert"`, é controlado por um parâmetro de URL de valor fechado (valor desconhecido é ignorado) e **não** é propagado pelos links de filtro, ordenação e paginação da tela. Todo redirecionamento da rota de download usa destino **relativo** (`Location: /...`), nunca uma URL absoluta montada a partir do endereço interno do servidor — em produção o Next escuta em `0.0.0.0` atrás do proxy, e uma URL absoluta derivada da requisição apontaria para esse host.
- **RF-19** — A rota de download exige o mesmo nível de autenticação das páginas: como rotas desse tipo não passam pelo layout do CRM, a verificação é feita na própria rota (cookie ausente ⇒ `/login`) e a autorização efetiva continua sendo a validação do token pela API.
- **RF-20** — O botão é um link nativo (sem componente `"use client"` nem handler de JavaScript), coerente com a área de relatórios (ADR-0031).

## Critérios de Aceite

- [ ] (RF-01) Os três endpoints respondem 401 (JSON padrão) sem token e 200 com sessão válida.
- [ ] (RF-02) Testes de schema: mesmas rejeições dos relatórios (data mal formatada, `from` < 2015-01-01, `from > to`, `sort` de outro relatório, `search` com 101 caracteres ou caractere de controle); `page`/`perPage` presentes não causam erro nem efeito; via HTTP, entrada inválida ⇒ erro de validação JSON em pt-BR.
- [ ] (RF-03) Resposta 200 traz os três cabeçalhos exatos e um corpo que uma biblioteca leitora de `.xlsx` abre sem erro.
- [ ] (RF-04) Nome do arquivo confere para cada relatório com período explícito e com período default (relógio fixo); com `search` informado, o nome não contém o termo.
- [ ] (RF-05) Cenário com 25 linhas: o arquivo tem 25 linhas de dados, na mesma ordem que a união das páginas do endpoint de relatório com os mesmos filtros, para `sort`/`order` não default e com `search`.
- [ ] (RF-06) Com o limite reduzido por injeção no teste (ex.: 3) e 4 linhas ⇒ 422 com o código próprio e a mensagem com os dois números; com exatamente o limite ⇒ 200. Teste unitário do service para a fronteira.
- [ ] (RF-07, RF-08, RF-12) Inspeção do XML interno do arquivo gerado (teste do gerador): `xl/styles.xml` contém os formatos numéricos de moeda `R$`, percentual e `dd/mm/yyyy` e uma fonte em negrito aplicada às células de cabeçalho; cada planilha tem `<cols>` com largura definida para todas as colunas usadas; nenhuma planilha contém elemento de fórmula (`<f>`).
- [ ] (RF-07) Leitura do arquivo: duas abas com os nomes certos; linha 1 da aba 1 = cabeçalhos do RF-09 na ordem; nenhuma linha extra além de cabeçalho + registros; aba "Resumo" com período, busca ("—" quando ausente), ordenação e data de geração (relógio fixo).
- [ ] (RF-08) Leitura do arquivo: célula monetária de 123456 centavos é o número `1234.56`; quantidade é número; margem de 3250 bps é o número `0.325` (ou equivalente percentual) e margem nula é célula vazia; a data de uma venda às 23:30 locais do dia D é uma célula de data no dia D (não D+1), e a de 00:10 locais do dia D+1 é D+1; verificação de runtime **obrigatória** convertendo/abrindo o arquivo com o LibreOffice (`/usr/bin/soffice`, modo headless): moeda `R$`, percentual, `dd/mm/aaaa` e cabeçalho em negrito exibidos.
- [ ] (RF-09) Colunas e valores conferem com o cenário para os três relatórios; produto excluído termina com " (excluído)"; situação em pt-BR.
- [ ] (RF-10) Valores do Resumo iguais ao `summary` do endpoint de relatório no mesmo cenário (inclusive `unlinked` em Clientes).
- [ ] (RF-11) A coluna WhatsApp traz o valor cadastrado como texto (caso com zero à esquerda preservado); `GET /reports/clients` continua sem a chave `whatsapp`.
- [ ] (RF-12) Cliente e produto com nome `=1+1` e `@cmd` são lidos de volta como texto idêntico (célula de tipo texto, sem fórmula); nome contendo caracteres fora de `Char` do XML 1.0 (teste unitário do gerador, com um controle e um surrogate solto) gera arquivo válido, sem esses caracteres.
- [ ] (RF-13, RF-10) Período sem vendas ⇒ 200, aba 1 só com cabeçalhos, Resumo com somas em zero e ticket médio/margem vazios; em Clientes o Resumo tem as duas linhas de "sem cliente vinculada".
- [ ] (RF-14) Vendas de outra consultora não aparecem no arquivo nem no Resumo; revisão de código confirma ausência de log com dado pessoal.
- [ ] (RF-15) Função geradora testada isoladamente (sem banco nem HTTP); revisão confirma número fixo de consultas.
- [ ] (RF-16, RF-20) Teste unitário do construtor do link de exportação (preserva `from`/`to`/`search`/`sort`/`order`, sem `page`); helper de estado: botão só em conteúdo; revisão: `<a href>` sem `"use client"`.
- [ ] (RF-17) Teste unitário da lógica da rota de download com `fetch` falso: saneia parâmetros inválidos (inclusive parâmetro repetido, com o mesmo resultado que a tela daria), envia o token no cabeçalho de autorização para a URL certa da API e repassa corpo e cabeçalhos; verificação de runtime: clicar em "Exportar planilha" baixa o arquivo com o nome do RF-04, e ele abre com as linhas da tela.
- [ ] (RF-18, RF-19) Todo destino de redirecionamento devolvido pela lógica da rota começa com `/` (assert no teste unitário); verificação de runtime no servidor **standalone** iniciado com `HOSTNAME=0.0.0.0` e requisição com cabeçalho `Host` diferente (ex.: `crm.exemplo.test`): o `Location` da resposta é relativo (ou no host da requisição), nunca `0.0.0.0`.
- [ ] (RF-18) Teste unitário do mapeamento de falhas (sem cookie; 401; 422 de limite; 500; falha de rede; falha ao ler o corpo) para o destino de redirecionamento e o código do aviso; o construtor de links da tela não propaga o parâmetro do aviso; valor desconhecido do parâmetro não mostra aviso; verificação de runtime do aviso de limite; do aviso de indisponibilidade com a API no ar e **só** os endpoints `/reports/*/export` falhando (proxy/stub de teste na frente da API); e, à parte, da API totalmente fora do ar ⇒ tela de erro da aplicação com "Tentar novamente", sem JSON cru.
- [ ] (RF-19) Runtime: acessar a rota de download sem cookie ⇒ `/login`; com cookie de token inválido ⇒ `/login`.
- [ ] `bun run lint`, `bun run typecheck`, `bun run test` e o build da web verdes; a geração do `.xlsx` funciona no runtime de produção da API (Bun), verificado em runtime.

## Fora de Escopo

- Escolher colunas, exportar vários relatórios num só arquivo, CSV/PDF, agendamento ou envio por e-mail.
- Diálogo próprio de exportação com seleção de período (o período é o da tela).
- Exportar "A receber", estoque ou outras listagens do CRM.
- Gráficos, fórmulas, tabelas dinâmicas prontas ou identidade visual elaborada na planilha.
- Registro de auditoria das exportações (quem exportou, quando) — avaliar se o CRM passar a ter mais de uma usuária.
- Rate limit específico da exportação (rota autenticada, usuária única; o limite de linhas protege a memória).
- E2E automatizado (infra inexistente — REL-01).

## Restrições Conhecidas

- **Dependência nova**: biblioteca de escrita de `.xlsx` na API (decisão e justificativa no `plan.md`; gradua para ADR). Nenhuma dependência nova na web.
- A planilha representa dinheiro como número decimal em reais (centavos ÷ 100): é camada de apresentação, como a formatação do front — banco, API JSON e cálculos continuam em centavos inteiros.
- Célula de data do Excel não tem fuso: grava-se o dia local; a hora da venda não é exportada.
- LGPD: o arquivo contém dados pessoais (nome, WhatsApp) e passa a ficar sob guarda da consultora após o download; a exportação é ação explícita de usuária autenticada. Nada disso vai para log.
- O arquivo é montado em memória; o limite de 10.000 linhas mantém o tamanho na casa de poucos MB.
- O aviso de erro de exportação fica na URL: depois de uma nova tentativa bem-sucedida (o download não troca a página), ele continua visível até a consultora mexer em qualquer filtro. Limitação aceita (a área não usa JavaScript — RF-20).
- Configuração de ambiente inválida na web (ex.: `API_URL` ausente) fica fora do mapa de falhas do RF-18: resulta no erro genérico do Next, como já acontece nas páginas do CRM.
- Heranças do ADR-0031: ordenação/busca por nome seguem a collation do banco; links da área são `<a href>`.

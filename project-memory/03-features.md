# 03 — Funcionalidades

> Este documento descreve o **escopo conceitual** por fase. O acompanhamento de execução (itens, status, dependências) vive em [`specs/ROADMAP.md`](../specs/ROADMAP.md) — é lá que os agentes olham para saber o que fazer.

Escopo dividido em fases. A regra é entregar cada fase **usável de ponta a ponta** antes de começar a próxima — o feedback real da consultora redireciona as prioridades seguintes.

## Fase 1 — Landing page (primeira entrega)

Página profissional pública, com intenção de venda e captação.

- [ ] **Apresentação da consultora** — foto, história, forma de atendimento.
- [ ] **CTA principal: botão WhatsApp** — link `wa.me` com mensagem pré-preenchida. A venda fecha no WhatsApp; o site direciona.
- [ ] **Catálogo de destaque** — cards de produto (foto, nome, preço) com botão "Pedir pelo WhatsApp" que pré-preenche a mensagem com o nome do produto (rastreia qual produto gerou o contato).
- [x] **Catálogo público com carrinho (`/catalogo`)** — página de campanha enviada às clientes: filtros por orçamento e categoria, escolha de cor/fragrância, pedido no navegador e envio formatado para o WhatsApp da consultora. Conteúdo estático; não registra nada no CRM (ADR-0029, LP-15). Produtos atualizados em 2026-12-04 (LP-16): 31 kits, preço "de" opcional e 5 faixas de orçamento.
- [ ] **Captura de leads** — formulário (nome, WhatsApp, interesse) com **isca de conversão** (ex.: análise de pele gratuita, desconto na primeira compra, catálogo do mês). Consentimento LGPD.
- [ ] **Prova social** — depoimentos de clientes.
- [ ] SEO básico, mobile-first, página rápida.
- [ ] Leads gravados no banco → aparecerão no CRM na Fase 2.

## Fase 2 — CRM MVP

O mínimo que substitui o caderno/planilha.

- [ ] **Autenticação** — login da consultora (usuária única).
- [ ] **Clientes** — cadastro e listagem: nome, WhatsApp, aniversário, tom de pele, produtos que usa, observações, histórico de compras. Botão de abrir conversa no WhatsApp.
- [ ] **Leads** — lista dos cadastros vindos da landing, com status (novo → contatado → virou cliente / descartado).
- [ ] **Produtos & estoque** — catálogo dela: preço de custo, preço de venda, quantidade em mãos. Alerta de estoque baixo. Visão de capital parado em produto.
- [ ] **Vendas** — registrar venda: cliente, itens, valor, forma de pagamento e **data da venda** (pré-preenchida com hoje, alterável para qualquer data passada — permite reinserir histórico e lançar em lote; ADR-0025). Suporte a **fiado/parcelado** com controle de "quem me deve" e baixa de pagamento. Venda dá baixa no estoque. **Cancelar** (a venda existiu e não se concretizou) e **excluir** (a venda nunca existiu — duplicata, erro de digitação) são ações distintas e coexistem; excluir reverte o estoque conforme o estado da venda (ADR-0024).
- [ ] **Home / dashboard** — a home do CRM é a **central do dia** (bloco Hoje: cobranças com WhatsApp e mensagem pronta, compromissos de hoje, vendas a entregar, leads novos, encomendas sem estoque, aniversariantes da semana), com **Desempenho por período** (mês, ano, tudo ou intervalo de meses; comparação com o mesmo trecho do período equivalente; **Vendido**, Recebido, Lucro estimado, ticket; gráfico de 12 meses; meta por mês com ritmo; mais vendidos e melhores clientes) e **Posição agora** (a receber, em atraso, estoque). Todo número leva à lista filtrada que o gerou. CRM-14, ADR-0026/0027.

## Fase 3 — Relacionamento (a funcionalidade matadora)

O que gera recompra: lembrar de falar com a cliente certa na hora certa.

- [ ] **Lembretes de recompra** — produto consumível comprado há X dias ⇒ sugerir follow-up ("a base da Maria deve estar acabando").
- [ ] **Aniversariantes** — lista da semana/mês com mensagem pronta. A semana (hoje até hoje + 7) já está no bloco Hoje da home (CRM-14); falta a lista do mês inteiro.
- [ ] **Follow-up de leads** — lead sem contato há N dias aparece em destaque.
- [ ] **Central de tarefas do dia** — "com quem falar hoje", cada item com botão que abre o WhatsApp com mensagem modelo preenchida. **Entregue como a própria home do CRM** (bloco Hoje — CRM-14, ADR-0026); recompra e leads parados entram nela quando existirem.

## Fase 4 — Marketing e extras (conforme necessidade)

- [ ] Mini-campanhas: filtrar clientes (ex.: compraram skincare, não compram há 60 dias) + mensagem modelo para copiar/enviar.
- [x] Relatórios (MKT-02, ADR-0031): área `/crm/reports` com Produtos (qtd, faturamento, lucro, margem), Clientes (compras, total, ticket médio, última compra) e Vendas, com período por dia, busca, ordenação e paginação; a home mantém o top 5 com "Ver tudo".
- [x] Exportação `.xlsx` dos relatórios (MKT-05, ADR-0032): botão "Exportar planilha" em cada relatório, com todas as linhas filtradas (até 10.000), aba de dados + aba Resumo; clientes com WhatsApp.
- [ ] Categoria de produto com filtro nos relatórios (MKT-06).
- [ ] Agenda de sessões de demonstração/análise de pele.
- [ ] Metas e acompanhamento de comissão/nível na Mary Kay.

## Ideias estacionadas (não fazer agora)

Registrar aqui o que surgir de ideia para não perder — e para não virar escopo antes da hora.

- Multi-tenant (SaaS para outras consultoras de venda direta).
- Integração oficial com WhatsApp Business API (envio automático).
- Pedidos online com checkout.

# Roadmap

**Este é o documento de trabalho dos agentes.** Registro de tudo que foi, está sendo e será construído — do início do projeto ao fim. Quando o humano disser "continue o roadmap" (ou equivalente), o agente lê este documento, pega o próximo item elegível e executa pelo fluxo correto — sem precisar de prompt detalhado.

## Como funciona

### Status de cada item

| Marcador | Significado |
|---|---|
| `[ ]` | Pendente |
| `[>]` | Em andamento — spec/trabalho em `specs/{slug}` |
| `[R]` | Em revisão — handoff entregue, aguardando revisão + commit do humano |
| `[x]` | Concluído — trabalho commitado |
| `[-]` | Cancelado/adiado (manter no documento com nota do porquê) |

### Regras de operação (agente)

1. **Próximo item elegível** = primeiro `[ ]` da fase ativa cujas dependências estejam `[x]` (ou `[R]`, se a dependência for só de código já validado). Itens `(humano)` nunca são executados pelo agente — apenas lembrados no handoff.
2. Um item = um ciclo do fluxo roteado por `.claude/rules/workflow/dev-flow-routing.md` (não-trivial → `clientela-spec-driven`). Ao iniciar: marcar `[>]` e anotar o slug (`→ specs/{slug}`). Ao entregar handoff: marcar `[R]`.
3. Marcar `[x]` somente quando o trabalho estiver **commitado** (verificável em `git log`) — normalmente na sessão seguinte ao handoff, ou quando o humano confirmar.
4. Escopo novo descoberto no meio do caminho → **novo item** na fase certa (nunca inchar o item atual). Mudança de prioridade/escopo relevante → registrar no Decisions Log ou ADR.
5. Não pular de fase com itens de código pendentes sem decisão explícita do humano.
6. Este documento não substitui as specs: o *o quê detalhado* de cada item nasce no `spec.md` do seu ciclo.

### Regras para o humano

- Revisar e commitar os itens `[R]` (o handoff sempre traz a mensagem de commit sugerida).
- Os itens marcados `(humano)` são seus — agente não consegue fazê-los.
- Reordenar/adicionar/cortar itens é sempre seu direito: edite este arquivo.

---

## Fase 0 — Fundação (concluída)

- [x] **F0-01** — Memória do projeto (`project-memory/`: visão, arquitetura, features, domínio, ADRs 0001–0006)
- [x] **F0-02** — Harness agêntico: rules (workflow, typescript, git, security), skills `clientela-spec-driven`/`clientela-fix`, 4 agents, templates de spec
- [x] **F0-03** — Guardrails mecânicos de git em `.claude/settings.json` (deny + hook PreToolUse; git de escrita é do humano — ADR-0006)
- [x] **F0-04** — Esqueleto do monorepo (Bun workspaces: `apps/web` Next 16 + Tailwind 4, `apps/api` Elysia, `packages/shared` Zod) com `lint`/`typecheck`/`test` verdes

## Fase 1 — Landing page

> Objetivo: página profissional no ar, capturando leads e direcionando vendas pro WhatsApp. Detalhes de escopo: `project-memory/03-features.md`.

### Base técnica

- [x] **LP-01** → `specs/dev-db-drizzle-leads` — Banco local de desenvolvimento: `docker-compose.dev.yml` com Postgres + setup Drizzle na API (`drizzle-kit`, client, convenções de `database.md`) + migração inicial com tabela `leads` (com `consent_at`) — _dep: nenhuma_
- [x] **LP-02** → `specs/leads-capture-api` — API: módulo `leads` — `POST /leads` público com schema de `packages/shared`, rate limit por IP, honeypot anti-bot, persistência; testes de integração com Testcontainers — _dep: LP-01_

### Página

- [x] **LP-03** → `specs/landing-page-structure` — Estrutura da landing: layout mobile-first com seções hero (foto + proposta + CTA WhatsApp), sobre a consultora e depoimentos — conteúdo placeholder; shadcn/ui instalado e configurado — _dep: nenhuma_
- [x] **LP-04** → `specs/whatsapp-cta` — Componente WhatsApp CTA: link `wa.me` com mensagem pré-preenchida parametrizável (número/mensagem via env/config) — _dep: LP-03_
- [x] **LP-05** → `specs/featured-catalog` — Catálogo de destaque: cards de produto (foto, nome, preço) com "Pedir pelo WhatsApp" pré-preenchendo o nome do produto; dados estáticos em config nesta fase (o CRM alimentará depois) — _dep: LP-04_
- [x] **LP-06** → `specs/lead-capture-form` — Formulário de captura de lead com isca de conversão: react-hook-form + schema compartilhado, consentimento LGPD explícito, server action → API, estados de sucesso/erro — _dep: LP-02, LP-03_
- [x] **LP-07** → `specs/landing-seo-polish` — SEO e polimento: `generateMetadata`, Open Graph, sitemap/robots, imagens via `next/image`, passe de performance (Lighthouse) e acessibilidade — _dep: LP-03..LP-06_
- [x] **LP-14** → `specs/landing-visual-refinement` — Refinamento visual da landing: header fixo, marca "Lais Barbosa", fotos reais (`project-memory/UI-resources`, autorizadas pelo humano), melhoria das seções de depoimentos e contato, animações CSS — _dep: LP-07_
- [x] **LP-15** → `specs/public-catalog-cart` — Catálogo público `/catalogo` (Natal Rosa): página enviada às clientes com filtros, escolha de cores/fragrâncias, carrinho e envio do pedido formatado para o WhatsApp da consultora; layout idêntico à referência `pagina-catalogo-referencia/`, com correção dos bugs dela; conteúdo estático em `content/` — pedido do humano em 2026-12-03 — _dep: LP-04_ — handoff 2026-12-03: QA neutra APROVADA na rodada 2 (1944 testes, lint/typecheck/build, Playwright em 320/375/1280px contra o build de produção, conteúdo e estilos iguais à referência); ADR-0029; commitado em 2026-12-03 (`b6d261f`). Pendências: E2E permanente (REL-01), decisão sobre contraste, conferir `WHATSAPP_PHONE` de produção
- [x] **LP-16** → `specs/catalog-products-update` — Atualização dos produtos do catálogo `/catalogo`: 8 kits novos (31 no total), preço "de" opcional ("Preço de Natal"), 5 faixas de orçamento; carrinho e envio pelo WhatsApp inalterados; referência `novo-catalogo/` — pedido do humano em 2026-12-04 — _dep: LP-15_ — QA neutra APROVADA na rodada 1 (1955 testes, lint/typecheck/build, Playwright em 320/375/1280px); commitado em 2026-12-04 (`2787735`). Pendente do humano: OK para as duas correções feitas sobre a referência (linha de economia oculta quando zero; subtítulos do guia de cores)

### Conteúdo e conformidade (humano)

- [ ] **LP-08** `(humano)` — Conteúdo real: fotos, história da consultora, depoimentos de clientes, lista de produtos de destaque com preços, texto da isca de conversão
- [ ] **LP-09** `(humano)` — Verificar diretrizes da Mary Kay para divulgação por consultoras (uso de marca/logo/preços em site próprio)
- [x] **LP-10** `(humano)` — Registrar domínio e decidir subdomínios — feito em 2026-07-17: `consultoralaisbarbosa.com.br` (ADR-0009)

### No ar

- [x] **LP-11** → `specs/production-deploy` — Deploy: Dockerfiles (web standalone, api), `docker-compose.yml` de produção com Caddy (HTTPS automático) + Postgres com volume; script de deploy via SSH — _dep: LP-01..LP-07_
- [x] **LP-12** `(humano)` — Provisionar VPS (Hostinger), apontar DNS, rodar primeiro deploy — VPS KVM 2 e domínio comprados (2026-07-17); guia em `docs/deploy-vps.md`. **Primeiro deploy executado via GitHub Actions** (pipeline do ADR-0011, modelo pull por GHCR), confirmado pelo humano em 2026-08-06 — data derivada do commit que disparou o pipeline (`59929fe`, 2026-07-20). **A partir daqui existe banco de produção com dados reais**: toda migração futura precisa ser avaliada quanto a destrutividade (ver `database.md` e a skill `drizzle-safe-migrations`)
- [ ] **LP-13** — Backup diário do Postgres para fora da VPS (destino a decidir — gera ADR) — _dep: LP-12_ — **desbloqueado e agora é o item de maior risco em aberto**: desde o LP-12 há dados reais em produção sem nenhuma cópia fora da VPS. "Backup que fica só dentro da VPS não é backup" (`02-architecture.md`)

## Fase 2 — CRM MVP

> Objetivo: substituir caderno/planilha. Invariantes do domínio: `project-memory/04-domain-model.md`.
>
> Status verificado em 2026-08-05: CRM-01..CRM-07, CRM-09 e CRM-10 estão commitados na `main` (commit `59929fe`, "Phase two complete – first version of the CRM"). Restam apenas o CRM-08 e os itens das fases seguintes.

- [x] **CRM-01** → `specs/crm-auth` — ADR + implementação de autenticação (usuária única): login, sessão, guard das rotas da API e do grupo `(crm)` no web — _dep: LP-01_ — ADR-0012; handoff 2026-07-17
- [x] **CRM-02** → `specs/crm-layout` — Layout do CRM: navegação mobile-first do grupo `(crm)`, shell autenticado — _dep: CRM-01_ — handoff 2026-07-17
- [x] **CRM-03** → `specs/crm-clients` — Clientes: CRUD com campos do domínio (aniversário, tom de pele, observações), busca, botão WhatsApp — _dep: CRM-02_ — handoff 2026-07-18 (BUG-001/002 registrados)
- [x] **CRM-04** → `specs/crm-leads` — Leads no CRM: lista dos capturados na landing, status (novo → contatado → convertido/descartado), conversão lead → cliente — _dep: CRM-02_ — handoff 2026-07-18 (fecha known-issue do rate limit; BUG-003 registrado)
- [x] **CRM-05** → `specs/crm-products` — Produtos & estoque: CRUD com custo/preço em centavos, quantidade, alerta de estoque baixo, capital parado — _dep: CRM-02_ — handoff 2026-07-18 (QA 2 rodadas: CRÍTICO de RSC×client corrigido; lesson graduada)
- [x] **CRM-06** → `specs/crm-sales` — Vendas: registro com itens, baixa atômica de estoque, formas de pagamento, fiado/parcelado com recebíveis e baixa de pagamento ("quem me deve") — _dep: CRM-03, CRM-05_ — handoff 2026-07-18 (ADR-0013; fecha known-issue LGPD×vendas; BUG-004/005 registrados)
- [x] **CRM-07** → `specs/crm-dashboard` — Dashboard: vendas do mês, lucro estimado, a receber, meta mensal — _dep: CRM-06_ — handoff 2026-07-19 (ADR-0014 snapshot de custo/lucro/meta; QA APROVADO 674 testes; size L)
- [ ] **CRM-08** — Catálogo da landing alimentado pelos produtos do CRM (flag "destaque") — _dep: CRM-05_
- [x] **CRM-09** → `specs/crm-orders` — Pedidos de reposição: controle do que a consultora precisa pedir à Mary Kay, com ciclo de status (rascunho → pedido → entregue / cancelado), itens vinculados a produtos, sugestão a partir do estoque baixo e entrada atômica de estoque na entrega — _dep: CRM-05_ — handoff 2026-07-20 (ADR-0015; QA APROVADO rodada 1, 784 testes)
- [x] **CRM-10** → `specs/order-item-client-link` — Encomendas de clientes no pedido: vínculo opcional de cliente por item (join derivado, sem snapshot — ADR-0016), cadastro rápido de cliente no form (nome + WhatsApp) e visão "para quem é" no detalhe — _dep: CRM-03, CRM-09_ — handoff 2026-07-20 (ADR-0016; QA APROVADO rodada 1, 807 testes, runtime provado)
- [x] **CRM-11** → `specs/product-purchase-discount` — Cadastro de produto com custo por desconto da consultora (atalhos 30%/35%/40% e custo manual), cálculo autoritativo no servidor e preservação de produtos legados — _dep: CRM-05, CRM-06, CRM-07, CRM-09_ — commit humano `9ce488f` em 2026-09-09 (ADR-0022; QA APROVADO rodada 2, 1226 testes)
- [R] **CRM-12** → `specs/sales-lifecycle-payment-plans` — Ciclo de venda em aberto até entrega e pagamento integral, reserva de estoque, planos de pagamento detalhados para dinheiro/PIX/cartão e previsão do valor a receber — _dep: CRM-06, CRM-07, CRM-09, CRM-11_
- [x] **CRM-13** → `specs/retroactive-sale-date-and-deletion` — Data da venda escolhível (campo pré-preenchido com hoje, alterável para qualquer data passada) e exclusão de venda pela consultora (reversão de estoque + remoção, com confirmação em dois passos) — _dep: CRM-12_ — handoff 2026-09-19; commitado pelo humano em `024c86f` (assinado). QA aprovada (1.317 testes, lint, typecheck, build e cadeia de migrações 0010→0014 verdes). Aguardando commit humano. — **revisão neutra adicional em 2026-09-19, pós-commit**: confirma zero CRÍTICOS e executa o ensaio de migração que faltava no DoD (`0000`→`0009`, dados no formato antigo, `0010`→`0014`), mas registra **4 ALERTAS + 4 SUGESTÕES** — o `review.md` da rodada anterior declarava "nenhum achado de qualquer severidade", o que não se sustentou. Achados em `specs/retroactive-sale-date-and-deletion/review.md`; nenhum bloqueia, todos são lacuna de cobertura ou texto impreciso, não defeito de comportamento
- [R] **CRM-14** → `specs/crm-home-period-and-daily-hub` — **Home do CRM redesenhada** (escopo ampliado pelo humano em 2026-09-23, uma spec só): bloco **Hoje** (central do dia: cobranças vencidas/vencendo com WhatsApp e mensagem pronta, agenda de hoje, vendas a entregar, leads novos, encomenda sem estoque, aniversariantes), bloco **Desempenho por período** (mês isolado, mês passado, ano, tudo e intervalo de meses; comparação com o mesmo trecho do período anterior; Vendido/Recebido/Lucro/ticket; gráfico de 12 meses; meta por mês com ritmo; top produtos e clientes), bloco **Posição agora** (a receber, a entregar, estoque) e drill-down de todo número para lista filtrada (filtro de data em vendas, filtro de atrasadas em cobranças). Decisões do humano em 2026-09-23: "Vendido" (não canceladas por `sold_at`) vira o número principal e base da meta (novo ADR emendando 0023/0025); home vira a central do dia (absorve REL-05 e REL-03); meta por mês com histórico; borda de mês e "atrasado" em `APP_TIME_ZONE` (fecha o known-issue do fuso) — _dep: CRM-13_ — origem: achado da revisão neutra do CRM-13 em 2026-09-19 (o histórico reinserido ficava certo e ilegível por período) — handoff 2026-09-24: QA neutra APROVADA na rodada 3 (1814 testes, lint/typecheck/build, 375px validado em build de produção); ADR-0026/0027; aguardando commit humano. Pendência: E2E (REL-01)

## Fase 3 — Relacionamento

- [ ] **REL-01** — Infra de E2E (Playwright) cobrindo login, captura de lead e registro de venda (fecha o known-issue) — _dep: CRM-06_
- [ ] **REL-02** — Lembretes de recompra: produto consumível comprado há X dias ⇒ sugestão de follow-up — _dep: CRM-06_ — quando pronto, aparece no bloco Hoje da home (CRM-14)
- [ ] **REL-03** — Aniversariantes da semana/mês com mensagem pronta — _dep: CRM-03_ — **parcialmente coberto pelo CRM-14** (2026-09-23): a janela de hoje até hoje + 7, com mensagem pronta, entra no bloco Hoje da home. Resta a lista do **mês inteiro**
- [ ] **REL-04** — Follow-up de leads parados (sem contato há N dias) — _dep: CRM-04_ — quando pronto, aparece no bloco Hoje da home (CRM-14)
- [x] **REL-06** → `specs/crm-appointments` — Agenda de compromissos: sessões de demonstração/análise de pele, entrega e follow-up, com vínculo a cliente **e a lead** (a isca da landing é uma sessão), vínculo opcional à venda gerada ("essa sessão virou venda?"), vista mobile-first Hoje/Semana/Próximos, botão "Confirmar pelo WhatsApp" e link "Adicionar ao Google Agenda" (sem OAuth). Decisão de fuso horário da aplicação — _dep: CRM-03, CRM-04, CRM-06_ — **movido de MKT-03** (Fase 4) por decisão do humano em 2026-08-05: precede o REL-05, que deve agregar os compromissos do dia. **Em produção desde 2026-08-06** (PR #2, `730e4b9`) — primeiro deploy com mudança de schema protegido pelo snapshot pré-migração do INF-07
- [ ] **REL-08** — Cadastro rápido: detectar pessoa duplicada pelo WhatsApp antes de criar (cliente ou lead) — _dep: REL-06_ — achado da QA do incremento em 2026-08-06: hoje nada impede criar a mesma pessoa duas vezes pelo formulário da agenda
- [-] **REL-05** — Central "com quem falar hoje" — **absorvido pelo CRM-14** em 2026-09-23 por decisão do humano: a própria home (`/crm`) vira a central do dia, e não uma tela separada. O que sobra deste item é plugar no bloco Hoje os sinais que ainda não existem — isso passa a fazer parte dos próprios REL-02 (recompra) e REL-04 (leads parados)

## Fase 4 — Marketing e extras

- [ ] **MKT-01** — Mini-campanhas: filtro de clientes + mensagem modelo para copiar — _dep: CRM-14_
- [x] **MKT-02** → `specs/crm-reports` — Relatórios: área `/crm/reports` com Produtos (qtd, faturamento, lucro, margem), Clientes (compras, total, ticket médio, última compra) e Vendas, com período por dia, busca, ordenação e paginação; a home mantém o top 5 e ganha "Ver tudo" — _dep: CRM-07, CRM-14_ — escopo fechado com o humano em 2026-12-22 (área nova, não expandir a home); dividido em duas entregas: esta e o MKT-05 (exportação) — handoff 2026-12-22 (ADR-0031; QA APROVADO na rodada 2, 2236 testes; size L) — commitado em `ca6c285`/`df20c8d`/`c548b4e` (branch `feature/crm-reports`)
- [-] **MKT-03** — Agenda de sessões de demonstração/análise de pele — **movido para a Fase 3 como REL-06** em 2026-08-05 (o humano priorizou; é pré-requisito da central do REL-05)
- [ ] **MKT-04** — Metas e acompanhamento de comissão/nível Mary Kay — _dep: CRM-07_
- [R] **MKT-05** → `specs/crm-reports-xlsx-export` — Exportação `.xlsx` dos relatórios: botão "Exportar" em cada relatório gerando a planilha com os filtros aplicados (período + busca + ordenação) — _dep: MKT-02_ — decisões do humano em 2026-12-22: formato `.xlsx` (não `.xlsm`); a exportação de clientes **pode** incluir o WhatsApp. Exige lib nova (ADR) e rota de download autenticada repassada pelo Next — handoff 2026-12-22 (ADR-0032; QA APROVADO na rodada 1, 2420 testes; size L)
- [ ] **MKT-06** — Categoria de produto: campo no cadastro + filtro por categoria no relatório de Produtos — _dep: MKT-02_ — descoberto no MKT-02 em 2026-12-22: `products` não tem categoria, então o filtro pedido não coube naquela entrega

## Infra contínua (sem fase — quando o gatilho disparar)

- [x] **INF-01** → `specs/github-actions-ci-deploy` — CI (lint + typecheck + testes) quando houver remote — _gatilho disparado: humano vai publicar o repo no GitHub (2026-07-17)_
- [x] **INF-04** → `specs/github-actions-ci-deploy` — Deploy contínuo via GitHub Actions (push na `main` → CI → deploy SSH na VPS), substituindo o deploy manual da máquina local (decisão do humano; gera ADR) — _dep: INF-01, LP-11_
- [x] **INF-07** — Snapshot do banco antes da migração no pipeline de deploy (fail-closed, retenção 5, `~/backups/predeploy-<tag>-<UTC>.sql.gz` na VPS) — ADR-0019; **commitado e deployado em 2026-08-06** (PR #1, `d8756e8`), snapshot confirmado na VPS pelo humano; edição direta (infra/docs), size P — pedido do humano em 2026-08-06, após o LP-12 confirmar que há dados reais em produção. **Não substitui o LP-13** (cópia externa)
- [R] **INF-09** — Proxy único da VPS compartilhada (pedido do humano junto com a F2-13 do Gizito): o Caddy sai do compose e vira o `proxy/` do repositório `infra-vps`; o `web` entra na rede externa `clientela-edge` (alias `clientela-web`); script `./compose` com o `.image-tag`; o deploy limpa só as imagens `clientela-*`; a pasta vai para `/srv/apps/clientela` — ADR-0028; edição direta (infra/docs), size P; a troca na VPS é do humano, pelo `docs/proximos-passos.md` do `infra-vps`
- [ ] **INF-08** — Gate contra reexport de Server Action: regra de lint proibindo `export { … } from "…/actions"` em arquivo `"use server"`, **ou** teste pós-build lendo `.next/server/server-reference-manifest.json` e assertando o mínimo de ids por rota — _gatilho disparado_: o bug de 2026-08-06 (agenda inteira com `404 Server action not found` em produção) passou por lint, typecheck, 1119 testes e `next build`; hoje a única proteção é um comentário e uma lesson
- [ ] **INF-02** — `linker: "isolated"` no Bun — _gatilho: segundo bug de phantom dependency_
- [ ] **INF-03** — Turborepo — _gatilho: pipeline > 2–3 min ou > 5 packages_
- [x] **INF-06** — Split de domínios para produção: landing na raiz + CRM em `gestao.*` (Caddy por host, env `CRM_DOMAIN`, seed da consultora em produção, guia de deploy atualizado — ADR-0017) — pedido do humano em 2026-07-20; edição direta (docs/infra); commitado em `59929fe`
- [x] **INF-05** → `specs/ghcr-image-deploy` — Deploy por imagens via GHCR: pipeline builda e publica (`web`/`api`/`migrate`), VPS só faz pull+up — servidor fica apenas com arquivos de infra (pedido do humano; gera ADR que substitui parte do 0010) — _dep: INF-04_

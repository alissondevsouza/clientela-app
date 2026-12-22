# Decisões (ADRs)

Registro de toda decisão importante do projeto — técnica ou de produto — no formato **ADR** (Architecture Decision Record): um arquivo por decisão, numerado, imutável depois de aceito. Se uma decisão mudar, não edite o ADR antigo: crie um novo que o **substitui** e marque o antigo como substituído.

## Quando escrever um ADR

Sempre que uma escolha for cara de reverter ou alguém no futuro puder perguntar "por que isso é assim?": escolha de tecnologia/biblioteca, padrão de código ou de dados, mudança de escopo, estratégia de deploy, etc.

## Índice

| # | Decisão | Status |
|---|---|---|
| [0001](./0001-documentation-as-persistent-memory.md) | Documentação versionada como memória persistente do projeto | Aceito |
| [0002](./0002-stack-nextjs-bun-postgres.md) | Stack: Next.js (web) + Bun (API) + PostgreSQL | Aceito |
| [0003](./0003-vps-docker-hosting.md) | Hospedagem em VPS única com Docker Compose | Aceito |
| [0004](./0004-typescript-toolchain.md) | Toolchain: Elysia, Drizzle, Zod, Vitest, Biome, shadcn/ui | Aceito |
| [0005](./0005-spec-driven-harness.md) | Harness spec-driven com revisão neutra adversarial | Aceito |
| [0006](./0006-git-human-only.md) | Operações git de escrita exclusivas do humano (GPG) | Aceito (commit liberado ao agente pelo ADR-0030) |
| [0007](./0007-postgres-18-postgresjs-driver.md) | Postgres 18 (uuidv7 nativo) + driver postgres.js | Aceito |
| [0008](./0008-production-deploy-pattern.md) | Deploy: Compose de produção com Caddy; API sem exposição pública | Aceito (item 4 substituído pelo ADR-0010; item 3 pelo ADR-0011; o Caddy no compose, pelo ADR-0028) |
| [0009](./0009-domain-consultoralaisbarbosa.md) | Domínio consultoralaisbarbosa.com.br (raiz + www, sem subdomínios) | Aceito (item "sem subdomínios" substituído pelo ADR-0017) |
| [0010](./0010-github-actions-deploy.md) | CI + deploy contínuo via GitHub Actions (substitui o deploy manual do ADR-0008) | Aceito (mecanismo de entrega substituído pelo ADR-0011) |
| [0011](./0011-ghcr-image-deploy.md) | Deploy por imagens via GHCR (modelo pull; VPS só recebe infra) | Aceito |
| [0012](./0012-session-auth-strategy.md) | Autenticação do CRM: sessão própria DB-backed com token opaco | Aceito |
| [0013](./0013-sales-snapshot-set-null.md) | Vendas imutáveis: snapshot + FK SET NULL (LGPD × histórico) | Aceito (item 3, "sem edição de venda: apenas cancelamento", emendado pelo ADR-0024) |
| [0014](./0014-cost-snapshot-estimated-profit.md) | Lucro estimado por snapshot de custo na venda (+ meta mensal e summary agregado) | Aceito (decisões 3 e 4 e o "mês em UTC" emendados pelos ADR-0026/0027) |
| [0015](./0015-orders-lifecycle-concurrency.md) | Pedidos: transições por endpoints explícitos; exclusividade só onde há efeito colateral | Aceito |
| [0016](./0016-personal-data-snapshot-boundary.md) | Snapshot de dado pessoal só com fundamento; sem fundamento, join + apagamento propagado | Aceito |
| [0017](./0017-crm-subdomain-gestao.md) | CRM em subdomínio gestao.* (split por host no Caddy; substitui parcialmente o 0009) | Aceito (o Caddy passa a ser o proxy da VPS, ADR-0028) |
| [0018](./0018-app-time-zone.md) | Fuso de referência da aplicação (`APP_TIME_ZONE = America/Sao_Paulo`), recorte de dia em TS | Aceito (divergência do dashboard encerrada pelo ADR-0026) |
| [0019](./0019-pre-deploy-db-snapshot.md) | Snapshot do banco antes da migração, fail-closed, no pipeline de deploy | Aceito |
| [0020](./0020-crm-created-lead-consent.md) | Consentimento de lead criado pelo CRM (`source = "crm_manual"`) | Aceito |
| [0021](./0021-shared-claude-codex-harness.md) | Harness compartilhado entre Claude Code e Codex | Aceito |
| [0022](./0022-product-purchase-cost-mode.md) | Custo de produto manual ou derivado do desconto de compra | Aceito |
| [0023](./0023-sale-lifecycle-and-payment-plans.md) | Ciclo de venda em aberto, planos de pagamento e reserva de estoque | Aceito ("Tempo canônico do banco" e "Faturamento por conclusão" emendados pelos ADR-0025 e ADR-0026) |
| [0024](./0024-sale-deletion-by-consultant.md) | Exclusão de venda pela consultora (emenda "venda não se apaga") | Aceito |
| [0025](./0025-business-dates-and-sold-at-revenue.md) | Datas de negócio informadas pela usuária e faturamento por `sold_at` | Aceito (item 6 emendado pelo ADR-0026) |
| [0026](./0026-sold-revenue-and-daily-hub-home.md) | "Vendido" como faturamento principal e home do CRM como central do dia | Aceito |
| [0027](./0027-monthly-goals-history.md) | Meta mensal com histórico e herança (`monthly_goals`) | Aceito |
| [0028](./0028-shared-vps-proxy.md) | Proxy único da VPS compartilhada (infra-vps); Caddy sai do compose; rede `clientela-edge` | Aceito |
| [0029](./0029-public-catalog-whatsapp-order.md) | Catálogo público `/catalogo`: conteúdo estático, pedido só no navegador, envio pelo WhatsApp; exceção de contraste AA | Aceito |
| [0030](./0030-agents-may-commit.md) | Agente do Claude Code pode commitar na branch de trabalho (emenda o 0006) | Aceito |
| [0031](./0031-reports-area-read-model.md) | Área de Relatórios: read-model próprio, período por dia, escopo Vendido reconciliado com a home | Aceito |
| [0032](./0032-reports-xlsx-export.md) | Exportação `.xlsx` dos relatórios: `write-excel-file`, rota de download pela web, planilha como apresentação | Aceito |

## Template

```markdown
# ADR-NNNN — Título curto da decisão

- **Status**: Proposto | Aceito | Substituído por ADR-XXXX
- **Data**: AAAA-MM-DD

## Contexto

Qual problema ou situação exigiu uma decisão. O que estava em jogo.

## Decisão

O que foi decidido, de forma direta.

## Alternativas consideradas

O que mais foi avaliado e por que não foi escolhido.

## Consequências

O que essa decisão implica — o que ganhamos, o que aceitamos perder,
o que ela facilita ou dificulta daqui pra frente.
```

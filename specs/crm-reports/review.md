---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: review
status: done
round: 2
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md, plan.md, validate.md]
---

# Review: Área de Relatórios do CRM (Rodada 2)

## Resumo

Os critérios de aceite têm teste ou evidência de runtime, e os quatro achados da rodada 1 foram resolvidos. A mudança no guard não concede acesso em nenhum caminho testado. Restam um ALERTA não bloqueante de documentação e uma SUGESTÃO.

Arquivos revisados: o diff contra `main` e os arquivos não rastreados de `apps/` e `packages/`, mais `known-issues.md`, `bugs-backlog.md`, `ROADMAP.md` e ADR-0031.

## Checklist

### Correção e edge cases
- [x] Lógica conforme os critérios de aceite do spec.md
- [x] Edge cases: vazio, zero, borda de dia, empates, caractere de controle, página extrema
- [x] Tratamento de erro sem internals

### Arquitetura
- [x] Camadas e DI por construtor
- [x] Zod nas fronteiras, com schemas de `packages/shared`
- [x] Server Components; `"use client"` só nos `error.tsx`
- [x] Dinheiro em centavos inteiros; leitura em transação `repeatable read`

### Banco
- [x] Sem migração; sem N+1; paginação com desempate até chave única

### Segurança e LGPD
- [x] Rotas autenticadas; consultora sai do token
- [x] SQL parametrizado, ordenação por mapa fechado, LIKE escapado
- [x] Sem WhatsApp no contrato; sem dado pessoal em log

### Testes
- [x] Critérios com teste ou evidência de runtime
- [x] Integração com Postgres real
- [x] Testes existentes não relaxados: nos da API só mudou a composição do `createApp`; em `nav-items.test.ts` só há casos novos; em `auth.test.ts` as expectativas ficaram mais específicas (`reason`), coerentes com RF-37

### Escopo
- [x] Tasks implementadas. A mudança em `auth.ts`, no layout e em `app/error.tsx` está fora do plano, mas é exigida por RF-37 e consta do Decisions Log
- [ ] Memória atualizada (achado 1)

## Problemas Encontrados

| # | Severidade | Descrição | Arquivo | Como corrigir |
|---|-----------|-----------|---------|---------------|
| 1 | ALERTA (não bloqueante) | A regra nova do guard (401 leva a `/login`; API indisponível vira tela de erro) só está no `progress.md`. O item 5 do ADR-0012 ainda descreve só o redirect, e o ADR-0031 não cita a mudança. O `CLAUDE.md` pede memória atualizada na mesma sessão; sem isso, alguém pode "restaurar" o comportamento antigo | `project-memory/decisions/0012-*.md` (item 5); `project-memory/decisions/0031-reports-area-read-model.md` | Registrar a distinção num ADR (emenda ao 0012 ou item no 0031) antes do handoff |
| 2 | SUGESTÃO | Se só `/auth/me` falhar, a tela mostra o erro, mas o payload traz os dados da página (nomes de clientes). Só recebe quem tem token aceito pela API naquele request; com token inválido não vem dado. O Next renderiza a página em paralelo ao layout, e o mesmo ocorre no redirect, caminho anterior ao diff | `apps/web/src/app/(crm)/layout.tsx:40` | Registrar em `known-issues.md` que o layout não protege dados: toda página nova do CRM precisa buscá-los com o token. Impedir o payload exigiria validar a sessão em cada página |

## Avaliação da mudança de autenticação

- **(a) Acesso sem sessão confirmada**: nenhum caso de dado entregue a token inválido ou ausente. Com a sessão não confirmada, o shell não é montado. O único conteúdo servido é o do achado 2, ao dono do token.
- **(b) Chamadores de `fetchSession`**: são dois. O layout do CRM trata os dois motivos. O login só redireciona com `ok: true`; com a API fora, mostra o formulário.
- **(c) `error.tsx` na raiz**: passa a valer também para landing, catálogo e login, no lugar da tela padrão do Next, com texto genérico. Com a API fora, as três rotas responderam 200, sem mudança.
- **(d) ADR-0012 e `security.md`**: o default-deny continua na API e o guard da web continua fechado em caso de falha. Falta só o registro (achado 1).

## Achados da rodada 1

| # | Situação |
|---|----------|
| 1 — API fora levava a `/login` | Resolvido; reproduzido em runtime com retry e recuperação |
| 2 — cópias da regra Vendido sem registro | Resolvido em `known-issues.md` |
| 3 — `search=%00` dava 500 | Resolvido; 422 na API, descartado na web |
| 4 — `-0,0%` em vermelho | Resolvido, com teste |

## Veredito

**APROVADO** — lint, typecheck, testes e build verdes; nenhum CRÍTICO e nenhum ALERTA bloqueante.

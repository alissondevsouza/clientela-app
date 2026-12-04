# Rule: Git

> Política: [ADR-0006](../../../project-memory/decisions/0006-git-human-only.md) emendado pelo [ADR-0030](../../../project-memory/decisions/0030-agents-may-commit.md). Commits são assinados com GPG (chave do humano). Guardrails mecânicos em `.claude/settings.json` (Claude Code) e `.codex/rules/` + `.codex/hooks.json` (Codex — lá o commit continua bloqueado).

## O que agentes PODEM fazer

- Git **somente leitura**: `status`, `diff`, `log`, `show`, `blame`.
- Criar/trocar para a branch de trabalho (`git switch -c feature/{slug}` | `fix/{slug}`). Nunca trabalhar direto na `main`.
- **`git add` e `git commit` na branch de trabalho** (ADR-0030), com lint + typecheck + testes verdes. Antes de commitar, conferir o `git status`: nada de `.env`, segredo ou arquivo alheio à tarefa.
- Se a assinatura GPG falhar ou pedir senha: **parar** e entregar a mensagem de commit pronta ao humano. Nunca desligar a assinatura nem mexer na config do git.

## O que agentes NUNCA fazem

`push`, PR (criar/mergear), `cherry-pick`, `reset`, `tag`, qualquer alteração de histórico ou de config do git. `merge` e `rebase` só a pedido explícito do humano na conversa.

## Handoff (obrigatório ao fim de qualquer fluxo)

Informar ao humano: branch de trabalho, commits criados (hash + mensagem) ou, se não commitou, a(s) mensagem(ns) sugerida(s); arquivos alterados; resultado dos testes; e o que falta (push, PR).

## Convenções de commit

- **Conventional Commits** com descrição em pt-BR: `feat(sales): registra venda com baixa de estoque`.
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`. Scope = app/módulo (`web`, `api`, `shared`, `sales`, `harness`…).
- `main` protegida por convenção: commit sempre em branch de trabalho.
- Commits atômicos: um por milestone/unidade coerente.

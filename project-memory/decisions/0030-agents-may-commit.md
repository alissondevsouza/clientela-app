# ADR-0030 — Agente do Claude Code pode commitar na branch de trabalho

- **Status**: Aceito
- **Data**: 2026-12-03
- **Emenda**: ADR-0006 (git de escrita exclusivo do humano) — só no que diz respeito a `commit`

## Contexto

O ADR-0006 reservou todo git de escrita ao humano porque os commits são assinados com GPG e a senha da chave era pedida de forma interativa. Na prática, o handoff de cada ciclo terminava com o humano copiando mensagens de commit prontas. Em 2026-12-03, ao fechar o LP-15, o humano liberou o commit para o agente ("a partir de hoje você poderá commitar nesse repositório") e ajustou o guardrail em `.claude/settings.json`. Os commits do agente saíram assinados com a chave do humano (agente GPG com a senha em cache).

## Decisão

1. **O agente do Claude Code pode fazer `git commit`** na branch de trabalho (`feature/{slug}`, `fix/{slug}`), nunca direto na `main`. Commits seguem Conventional Commits em pt-BR, atômicos, e só com lint, typecheck e testes verdes.
2. **Continuam exclusivos do humano**: `push`, criação e merge de PR, `cherry-pick`, `reset`, `tag` e qualquer reescrita de histórico. `merge` e `rebase` só a pedido explícito do humano na conversa.
3. **Assinatura**: o commit usa a configuração do repositório (GPG do humano). Se a assinatura falhar ou pedir senha, o agente **para** e entrega o handoff com a mensagem sugerida — não desliga a assinatura nem altera config do git.
4. **Guardrail mecânico**: o hook e o `deny` de `.claude/settings.json` passam a bloquear só `push`, PR, `cherry-pick`, `reset` e `tag`.
5. **Roadmap**: com o commit feito pelo agente, o item pode ir a `[x]` no mesmo ciclo (o commit é verificável no `git log`); o handoff continua obrigatório, agora informando os hashes.
6. **Codex**: os guardrails de `.codex/` não mudam nesta decisão.

## Alternativas consideradas

- **Manter o ADR-0006 integral**: rejeitada pelo humano; o passo manual de commit não agregava revisão que o PR já não dê.
- **Liberar também push e PR**: não pedido. O push dispara CI e, na `main`, o deploy; fica com o humano.

## Consequências

- O humano revisa no PR em vez de revisar o working tree antes de commitar.
- As skills `clientela-spec-driven` e `clientela-fix`, as definições dos agentes e o `AGENTS.md` ainda descrevem o fluxo antigo ("sem commit"); em caso de conflito vale este ADR e o `git-workflow.md`. Reescrever esses textos é item de harness à parte.
- A mensagem do hook ainda cita "commit" entre as operações bloqueadas, embora não bloqueie mais.

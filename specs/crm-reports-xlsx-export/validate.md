---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: validate
status: done
round: 1
created: 2026-12-22
updated: 2026-12-22
depends_on: [tasks.md]
---

# Validate: crm-reports-xlsx-export (rodada 1)

## Comandos Executados

| Ferramenta | Comando | Status | Observação |
|------------|---------|--------|------------|
| Lint | `bun run lint` | ✅ | 482 arquivos, sem correções |
| Typecheck | `bun run typecheck` | ✅ | shared, web e api com código 0 |
| Testes | `bun run test` | ✅ 2420 passed, 0 failed | 115 arquivos, 57 s |
| Integração | incluída em `bun run test` | ✅ | Testcontainers, Postgres 18 |
| Build | `bun run --filter @clientela/web build` | ✅ | as três rotas `/crm/reports/*/export` saem dinâmicas (ƒ) |
| Instalação de produção da API | `bun install --frozen-lockfile --production --filter @clientela/api` (cópia fora do repo) | ✅ | 126 pacotes; `read-excel-file` não embarca |
| Auditoria | `bun audit` | ⚠️ sem regressão | 149 avisos, mesmo total com os manifests do `HEAD` |
| Runtime | roteiro abaixo | ✅ | |

## Ambiente de runtime

Web standalone (Node local, `HOSTNAME=0.0.0.0`), API sob Bun 1.3.14 a partir da instalação de produção acima, Postgres 18 descartável e semeado, proxy de teste entre web e API, Chrome headless (login pelo formulário) e LibreOffice headless. Não foram construídas as imagens Docker.

## Resultados de runtime

| Verificação | Resultado |
|---|---|
| Download pelo botão, 3 relatórios sem filtro | nome do RF-04; URL da tela não muda; 32/29/42 linhas (2, 2 e 3 páginas na tela) |
| Download com período, busca e ordenação não default | 20/17/22 linhas |
| Texto exibido no LibreOffice × células da tela, linha a linha e na ordem | iguais nos 6 arquivos, exceto o controle `\u0001` semeado, removido como manda o RF-12 |
| Resumo × `summary` da API, nos mesmos 6 filtros | iguais, inclusive "sem cliente vinculada" |
| Formatos no LibreOffice | `R$ 11.111.112,01`, `-R$ 5,00`, `19,0%`, `16/12/2026`; cabeçalho em negrito; nenhum `###` no CSV exibido nem no PDF |
| Datas de borda | 23:30 locais de 10/12 ⇒ 10/12; 00:10 de 11/12 ⇒ 11/12 |
| Texto literal | `=1+1`, `@cmd`, `+5511 Mais`, `_x0041_ Teste` intactos; zero elementos `<f>`; WhatsApp `00012345678` preservado |
| Isolamento | nada da outra consultora nem de venda cancelada nos arquivos |
| Limite real | 10.001 linhas ⇒ 422 com os dois números; 10.000 ⇒ 200 em 0,30 s, 526 KB |
| Aviso de limite na tela | exibido, com os filtros preservados |
| Só a exportação falhando (500, corpo cortado, conexão derrubada) | aviso de indisponibilidade na tela do relatório nos três casos |
| Propagação de `exportError` | 0 de 52 links; ausente do formulário; valor desconhecido não mostra aviso |
| API fora do ar | tela "Não foi possível carregar a página" com "Tentar novamente", sem JSON |
| Rota de download sem cookie / token inválido | 303 `/login` nas três |
| `Host: crm.exemplo.test` | todo `Location` relativo |
| Parâmetro repetido, `from` inválido, `sort` inválido | tratados como ausentes |
| Estado vazio | sem botão (3 relatórios sem venda e busca sem resultado) |
| 375px | botão 343×44 px; sem rolagem horizontal |
| Logs de API e web, inclusive 500 com busca | nenhum nome, WhatsApp ou termo de busca |

## Pendências

- Não verificado: Excel real, Google Planilhas, aplicativo de celular e leitor de tela.
- Não verificado: recuperação pelo "Tentar novamente" depois que a API volta (código anterior a esta feature).
- E2E automatizado: infra inexistente (REL-01), dispensado no plano.

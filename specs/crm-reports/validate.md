---
feature: crm-reports
module: reports (api) + web (crm) + shared
phase: validate
status: done
round: 2
created: 2026-12-22
updated: 2026-12-22
depends_on: [tasks.md]
---

# Validate: Área de Relatórios do CRM (Rodada 2)

## Comandos Executados

| Ferramenta | Comando | Status | Observação |
|------------|---------|--------|------------|
| Lint | `bun run lint` | ✅ | 473 arquivos, nenhum ajuste |
| Typecheck | `bun run typecheck` | ✅ | shared, api e web com código 0 |
| Testes | `bun run test` | ✅ | 2236 passed, 0 failed (62 s) |
| Integração | incluída em `bun run test` (Testcontainers) | ✅ | Postgres real |
| Build | `bun run --filter @clientela/web build` | ✅ | quatro rotas `/crm/reports*` dinâmicas; `/` e `/catalogo` seguem estáticas |
| Runtime | build standalone + API + Postgres 18 descartável + proxy de falhas + Chrome headless | ✅ | roteiro abaixo |

## Saída Relevante

```
Checked 473 files in 319ms. No fixes applied.
Tests  2236 passed (2236)
✓ Generating static pages using 7 workers (27/27)
```

### Guard do CRM sob falha (`GET /crm/reports/clients`, resposta HTTP crua)

| Falha simulada | Token válido | Token inválido | Sem cookie |
|---|---|---|---|
| nenhuma | 200, conteúdo | 307 `/login` | 307 `/login` |
| API toda em 502 | 500, tela de erro, sem dado | 500, sem dado | 307 `/login` |
| só `/auth/me` em 503 | 500, tela de erro; **nomes de clientes no payload**, sem o shell | 500, sem dado | 307 `/login` |
| só `/auth/me` em 401 | 307 `/login`; **nomes de clientes no corpo** | 307, sem dado | 307 `/login` |

Nenhuma resposta trouxe stack. A última linha mostra que o payload já acontece no caminho do redirect, que o diff não mudou.

### Roteiro de runtime

| Verificação | Resultado |
|-------------|-----------|
| Rolagem horizontal da página em 375, 768, 1024 e 1440px (índice e três relatórios) | ✅ nenhuma; tabela sem rolagem interna |
| Alvos em 375px | ✅ nenhum abaixo de 44px na área de relatórios |
| Cabeçalho em 768, 1024 e 1440px | ✅ 8 itens em uma linha; saudação inteira em 1024 e 1440px, oculta em 768px |
| Cabeçalhos ordenáveis, formulário GET e atalhos | ✅ URLs esperadas, volta à página 1, `aria-sort` e `aria-current` corretos |
| 30 cliques seguidos em atalhos | ✅ nenhum perdido |
| Paginação com empates | ✅ 46 produtos, 45 clientes e 46 vendas, sem repetição nem omissão |
| "Ver tudo" dos dois cards | ✅ mesmo período, mesmas 5 primeiras linhas |
| Página 99 | ✅ vai para a última, com filtros |
| Vazios (período, busca, só vendas sem cliente) | ✅ textos, ação, nota e filtros; sem cartões de totais |
| Só `/reports` em 500 | ✅ tela de erro sem texto da API; retry carrega |
| API fora do ar | ✅ tela de erro na mesma URL; retry com a API ainda fora permanece nela; ao religar, carrega |
| `/login`, `/` e `/catalogo` com a API fora | ✅ 200, sem mudança |
| Login, logout, token inválido | ✅ |
| Sessão apagada no banco e navegação interna | ✅ tela de erro; "Tentar novamente" leva a `/login` |
| `search=%00` e `search=a%0Ab` | ✅ API 422 em pt-BR; tela 200, busca descartada |
| Dado de outra consultora | ✅ ausente das linhas e dos totais |
| Contraste em Produtos | ✅ mínimo medido 4,74:1 |
| Logs da API e da web | ✅ sem nome, telefone ou termo buscado |

## Pendências

- Não verificado: outros navegadores, aparelho real, leitor de tela, navegação por teclado e aparência do skeleton.
- A situação "Concluída" foi conferida por teste de integração, não na tela.
- Contraste medido só em cinco elementos do relatório de Produtos.
- Leitura consistente entre página e totais sob escrita concorrente: só revisão de código.
- E2E dispensado pelo plano.

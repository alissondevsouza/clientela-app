---
feature: crm-reports-xlsx-export
module: reports (api) + web (crm) + shared
phase: review
status: done
round: 1
created: 2026-12-22
updated: 2026-12-22
depends_on: [spec.md, plan.md, validate.md]
---

# Review: crm-reports-xlsx-export (rodada 1)

## Resumo

Implementação fiel ao spec. Nenhum CRÍTICO nem ALERTA; cinco SUGESTÕES não bloqueantes. Escopo revisado: working tree sobre `c548b4e` (shared, api, web, lockfile e testes).

## Checklist

- [x] Lógica e casos de borda contra os critérios de aceite
- [x] Erro de domínio próprio, mapeado no error-handler central; sem catch que engole
- [x] Camadas: rota valida e delega; service sem HTTP; repository sem regra; lib de planilha importada só em `reports-xlsx.ts`
- [x] Zod na fronteira, com o mesmo construtor de filtros para relatório e exportação
- [x] Linhas e contagem no mesmo snapshot `repeatable read`; consultas em número fixo (2, 3 em Clientes)
- [x] SQL parametrizado; ordenação por mapa fechado; escopo por consultora
- [x] Rotas da API sob o guard; rota da web confere o cookie e a API valida o token
- [x] Token só no cabeçalho servidor-servidor; nenhum cabeçalho da API é repassado
- [x] WhatsApp fora do JSON (`''` constante no SQL e removido); sem dado pessoal em log ou nome de arquivo
- [x] Web: `<a href>` nativo, sem `"use client"` novo, 44px no mobile
- [x] Sem `any`, `as` ou `!` novos; sem migração (não há mudança de schema)
- [x] Testes pré-existentes: só ganharam o método novo do port nos fakes; nenhum assert relaxado
- [x] Nada fora do escopo

O termo de busca aparece no `Location` do redirecionamento, como o RF-18 exige ("com os mesmos filtros").

## Critérios de aceite

| Critério | Evidência |
|---|---|
| RF-01, 03, 04, 05, 06, 09, 10, 11, 13, 14 | `reports-export.integration.test.ts` + runtime |
| RF-02 | `packages/shared/src/reports.test.ts` + integração |
| RF-06 (fronteira) | `reports.service.test.ts` + 10.000/10.001 linhas reais |
| RF-07, 08, 12 | `reports-xlsx.test.ts` (valores e XML) + LibreOffice |
| RF-15 | `reports-xlsx.test.ts` isolado + revisão |
| RF-16, 20 | `reports-export.test.ts`, `reportViewState` em `reports-params.test.ts` + runtime |
| RF-17, 18, 19 | `reports-export.test.ts` + runtime standalone |
| Lint, typecheck, testes, build, Bun | `validate.md` |

Nenhum critério sem cobertura.

## Dependências

`write-excel-file` é a única dependência direta nova de produção; `read-excel-file` e `fflate` são de desenvolvimento e só aparecem em testes (`fflate` também embarca como transitiva). Justificativa no plano (D1). O lockfile trouxe transitivas pouco conhecidas (`archiver-node`, `@isaacs/nonrecursive-glob-match`, `worker-f`, `unzipper-esm`): os hashes das verificadas batem com o registro npm, os mantenedores são coerentes com os repositórios e não há script de instalação. Os avisos do `bun audit` ligados a `write-excel-file` são de versões que não entram na instalação de produção da API.

## Problemas Encontrados

| # | Severidade | Descrição | Arquivo | Como corrigir |
|---|-----------|-----------|---------|---------------|
| 1 | SUGESTÃO | O arquivo não declara nome nem tamanho de fonte; no LibreOffice o cabeçalho sai serifado e maior que as linhas. Só estética | `apps/api/src/modules/reports/reports-xlsx.ts:207` | Passar `fontFamily`/`fontSize` nas opções da biblioteca e conferir no LibreOffice |
| 2 | SUGESTÃO | "10.000" fixo no texto do aviso; se `REPORT_EXPORT_MAX_ROWS` mudar, o aviso mente | `apps/web/src/lib/reports-export.ts:39` | Formatar a constante de `@clientela/shared` |
| 3 | SUGESTÃO | Chamada à API sem tempo limite: API travada deixa o clique sem resposta. Os demais clients da web também não têm | `apps/web/src/lib/reports-export.ts:152` | `AbortSignal.timeout`, que já cairia no aviso de indisponibilidade; avaliar para todos |
| 4 | SUGESTÃO | Cookie com caractere ilegal em cabeçalho (`%0d%0a`) faz o `fetch` lançar e vira "indisponível", não `/login`. Só ocorre com cookie adulterado | `apps/web/src/lib/reports-export.ts:154` | Tratar token malformado como sessão ausente, se o guard fizer o mesmo |
| 5 | SUGESTÃO | Transitivas de produção publicadas há poucos dias (`minimatch` 11.0.21 em 21/12/2026) | `bun.lock:945` | Registrar a avaliação no ADR da biblioteca e considerar `minimumReleaseAge` no Bun |

## Pendência de processo

O ADR da biblioteca ainda não existe; o spec o prevê para a graduação.

## Veredito

**APROVADO**

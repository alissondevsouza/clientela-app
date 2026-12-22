# ADR-0032 — Exportação `.xlsx` dos relatórios: biblioteca, rota de download e planilha como apresentação

- **Status**: Aceito
- **Data**: 2026-12-22
- **Estende**: [ADR-0031](./0031-reports-area-read-model.md) (reutiliza o contrato de filtros e o módulo `reports`)

## Contexto

A consultora pediu poder levar os indicadores para uma planilha, escolhendo o período e o que exportar (MKT-05, segunda entrega do MKT-02). O humano decidiu em 2026-12-22: formato `.xlsx` (não `.xlsm`, que é o formato com macros e gera alerta de segurança) e a exportação de clientes pode incluir o WhatsApp. O projeto não tinha biblioteca de planilha, rota binária na API nem Route Handler na web.

## Decisão

1. **Um botão "Exportar planilha" por relatório**, exportando **todas** as linhas do conjunto filtrado na tela (período, busca, ordenação). Sem diálogo próprio nem escolha de colunas. Arquivo com duas abas: tabela pura (pronta para filtro/tabela dinâmica) e "Resumo" (filtros aplicados e totais).
2. **Biblioteca `write-excel-file`** (dependência de produção de `apps/api`), isolada em `reports-xlsx.ts` — único arquivo que a importa. `read-excel-file` e `fflate` são devDependencies, só para os testes lerem o arquivo e inspecionarem o XML interno. Confirmada sob Bun (runtime de produção) e Node (testes): 10.000 linhas em ~0,3 s e ~420 KB. **Plano B**: `exceljs`, atrás da mesma interface.
3. **A planilha é camada de apresentação**: dinheiro vai como número decimal em reais (centavos ÷ 100) com formato `R$`, margem como percentual, datas como o **dia local** (`APP_TIME_ZONE`) gravado à meia-noite UTC. Exceção consciente à regra "dinheiro só em centavos inteiros", equivalente à formatação do front — banco, contrato JSON e cálculos não mudam.
4. **Texto nunca vira fórmula**: toda célula de texto tem tipo texto explícito; caracteres inválidos em XML são removidos. Um nome como `=1+1` sai literal.
5. **Limite de 10.000 linhas** (`REPORT_EXPORT_MAX_ROWS`): acima disso a API responde 422 com código próprio — nunca um arquivo truncado em silêncio. Linhas e contagem saem do mesmo snapshot de leitura.
6. **WhatsApp só no caminho de exportação**: o contrato `GET /reports/clients` continua sem ele; a consulta só lê a coluna quando a chamada é de exportação.
7. **Download pela web, nunca direto da API**: três Route Handlers estáticos (`/crm/reports/{products,clients,sales}/export`) leem o cookie no servidor, chamam a API com o token e repassam o corpo com cabeçalhos fixos (`Content-Type` constante, nome de arquivo validado, `Cache-Control: no-store`). Como Route Handler não passa pelo layout do CRM, a rota verifica o cookie ela mesma; a autorização efetiva é a validação do token pela API.
8. **Redirecionamento em Route Handler é sempre relativo** (`Response` 303 com `Location: /...`). `NextResponse.redirect` com base em `request.url` é proibido: no build standalone com `HOSTNAME=0.0.0.0` atrás do proxy, o destino viraria `https://0.0.0.0:3000/...`.
9. **Falhas viram aviso na tela, não JSON**: a rota redireciona de volta ao relatório com um parâmetro fechado (`exportError=too-large|unavailable`) que a tela mostra como alerta e que os links de filtro não propagam. Com a API inteira fora, vale a tela de erro existente (ADR-0031 item 8).
10. **Sem log novo**: o arquivo contém dado pessoal (nome, WhatsApp); nada disso vai para log, nome de arquivo ou cabeçalho.

## Alternativas consideradas

- **`exceljs`**: mais difundida, mas pacote grande (leitura, CSV, streaming que não usamos) e manutenção lenta. Fica como plano B.
- **SheetJS (`xlsx`)**: a versão do registro npm está defasada (distribuição por tarball próprio) — pior para auditoria.
- **Gerar o OOXML à mão**: zero dependência, risco desproporcional.
- **CSV**: mais simples, mas perde tipos (moeda, data, percentual) e é exatamente onde a injeção de fórmula é um risco real.
- **Diálogo de exportação com seleção de período e colunas**: adiado — os filtros da tela já cumprem "escolher o período"; reavaliar se a consultora pedir.
- **Segmento dinâmico `[report]/export`**: descartado para não disputar roteamento com as pastas estáticas dos relatórios.

## Consequências

- A consultora leva qualquer relatório filtrado para o Excel/Planilhas em um clique.
- Primeira dependência de produção fora do núcleo (Elysia, Drizzle, Zod, driver): a árvore transitiva de `write-excel-file` entra no `bun.lock`. Na QA de 2026-12-22 os hashes conferidos batiam com o registro npm, não havia script de instalação e o `bun audit` manteve o mesmo total de avisos de antes; havia dependência transitiva publicada poucos dias antes — considerar `minimumReleaseAge` no Bun.
- Após o download o arquivo fica sob guarda da consultora (LGPD): a exportação é ação explícita de usuária autenticada e não há registro de auditoria — reavaliar se o CRM tiver mais de uma usuária.
- O arquivo é montado em memória; o limite de linhas mantém o custo baixo.
- Padrão reusável para futuras exportações (cobranças, estoque): gerador puro + método de serviço + rota binária + Route Handler de repasse.

# Known Issues — dívidas e drifts conhecidos

Dívidas técnicas deliberadas e desvios ("drifts") entre o documentado e o real, descobertos durante o desenvolvimento. Alimentado principalmente pela Phase 5 (graduação) do `clientela-spec-driven` e pelo `clientela-fix`.

Formato:

```markdown
## <título curto>
- **O quê**: <a dívida/o drift>
- **Impacto**: <o que pode dar errado enquanto existir>
- **Registrado em**: YYYY-MM-DD (specs/{slug} ou contexto)
- **Plano**: <quando/como resolver, ou "aceito por ora">
```

---

## ~~Helper pg-container sem limpeza de estado nem tratamento de Docker ausente~~ (resolvido)
- **O quê**: `apps/api/test/helpers/pg-container.ts` não expunha `truncateAll()` nem tratava Docker ausente.
- **Resolvido em**: 2026-07-17 (specs/leads-capture-api, Task 3.1) — `truncateAll()` + erro amigável com `{ cause }` preservada; caminho sem Docker provado na QA.

## ~~Rate limit do endpoint público cobre qualquer método em `/leads`~~ (resolvido)
- **O quê**: o guard `onRequest` de `leads.routes.ts` limitava qualquer método/variante de path de `/leads`.
- **Resolvido em**: 2026-07-18 (specs/crm-leads, Task 1.3) — guard restrito a `POST /leads` exato (método + path normalizado), com teste de regressão red→green; provado em runtime na QA (15× GET autenticado sem 429; POST público 429 após o limite; trailing slash coberto).

## `updated_at` depende do runtime Drizzle ($onUpdate), não de trigger
- **O quê**: `updated_at` de `leads` só atualiza em UPDATEs feitos via Drizzle; SQL cru não passa pelo `$onUpdate`.
- **Impacto**: nenhum hoje (não há UPDATE fora do Drizzle); vira bug silencioso se surgir escrita fora do ORM.
- **Registrado em**: 2026-07-16 (specs/dev-db-drizzle-leads, QA rodada 2)
- **Plano**: promover a trigger no banco se/quando houver escrita fora do Drizzle.

## ~~Exclusão física de cliente e de produto × histórico de vendas~~ (resolvido)
- **O quê**: exclusões físicas × invariante "venda não se apaga".
- **Resolvido em**: 2026-07-18 (specs/crm-sales, ADR-0013) — snapshot (`client_name`, `product_name`, `unit_price_cents`) + FKs `ON DELETE SET NULL`; exclusões seguem permitidas e a venda permanece íntegra e legível. Provado por integração e runtime na QA.

## `default 0` de `sale_items.cost_cents` é rede de segurança da migração, não comportamento
- **O quê**: a coluna `cost_cents` nasceu `NOT NULL default 0` (migração 0006) para não quebrar linhas pré-existentes. O default permanece para qualquer INSERT futuro que esqueça de setar o custo.
- **Impacto**: nenhum hoje — `createSale` é o único caminho de insert e sempre grava o snapshot real (provado por integração). Vira lucro inflado silencioso se surgir outro caminho de insert em `sale_items` sem custo. Itens de vendas anteriores à migração têm cost 0 (lucro superestimado) — irrelevante sem produção.
- **Registrado em**: 2026-07-19 (specs/crm-dashboard, ADR-0014)
- **Plano**: aceito por ora; se surgir novo caminho de escrita em `sale_items`, exigir custo explícito (remover o default ou validar na fronteira).

## `toSafeInteger` replicado em quatro repositories (gatilho de promoção disparado)
- **O quê**: a guarda `toSafeInteger` para agregados SQL (bigint → number seguro) está copiada em `products.repository.ts`, `sales.repository.ts`, `dashboard-performance.repository.ts` e `dashboard-today.repository.ts` (o antigo `dashboard.repository.ts` foi removido no CRM-14).
- **Impacto**: baixo (função trivial e estável); risco só de divergência se alguém "melhorar" uma cópia. A convenção atual do projeto é não cruzar a fronteira de módulo com util.
- **Registrado em**: 2026-07-19 (specs/crm-dashboard)
- **Plano**: promover a um `apps/api/src/lib/` compartilhado quando surgir a 4ª cópia ou uma mudança que precise valer para todas.
- **Atualização 2026-09-23** (`specs/crm-home-period-and-daily-hub`): o painel passou a ter dois repositories (`dashboard-performance`, `dashboard-today`) e o antigo saiu — são **quatro cópias** (`products`, `sales`, `dashboard-performance`, `dashboard-today`). O gatilho disparou; a promoção fica como refactor próprio para não inflar o CRM-14.
- **Atualização 2026-12-22** (`specs/crm-reports`): o destino já existe — `apps/api/src/lib/safe-integer.ts`, usado pelo módulo `reports`. As quatro cópias antigas continuam; migrá-las para o helper é o refactor pendente.

## ~~Dashboard: `date_trunc` usa TZ da sessão Postgres; label é UTC fixo~~ (resolvido)
- **Resolvido em**: 2026-09-23 (`specs/crm-home-period-and-daily-hub`, ADR-0026) — o painel recorta todo período com bounds calculados em `APP_TIME_ZONE` a partir do relógio injetado; `date_trunc(now())` e `monthLabel` em UTC saíram junto com o `GET /dashboard/summary`. Histórico abaixo.
- **O quê**: as queries de vendas/lucro do mês usam `date_trunc('month', now())` (TZ da sessão do Postgres) e são statements separados (fora de transação, cada uma reavalia `now()`), enquanto `monthLabel` é formatado em UTC fixo no service.
- **Impacto**: na virada de mês, rótulo e números podem discordar se o Postgres de produção não estiver em UTC. A semântica UTC/borda de fuso já é aceita na spec (ADR-0014).
- **Registrado em**: 2026-07-19 (specs/crm-dashboard, review.md SUGESTÃO)
- **Plano**: garantir `TimeZone=UTC` no Postgres de produção; opcionalmente agregar o summary numa única transação.

## Seletor de cliente do pedido não pré-semeia a opção da cliente vinculada fora da 1ª página
- **O quê**: na edição de rascunho, se a cliente vinculada ao item está além da 1ª página (100) e não há busca digitada, o `<select>` fica sem opção visível correspondente (parece "Reposição") — o valor uuid é preservado no save, sem perda de dado.
- **Impacto**: confusão visual apenas; nenhum dado perdido (provado na QA do CRM-10).
- **Registrado em**: 2026-07-20 (specs/order-item-client-link, review.md SUGESTÃO)
- **Plano**: semear as opções com `{id, name}` do próprio item quando presente; resolver junto de qualquer retoque na tela de pedidos.

## Produção tem dados reais e nenhuma cópia fora da VPS
- **O quê**: o primeiro deploy foi executado (LP-12, via GitHub Actions), então o Postgres de produção passou a acumular dados reais da consultora — clientes, vendas, recebíveis. O backup externo (LP-13) ainda não existe: hoje só há o volume `clientela_pg_data` dentro da própria VPS.
- **Impacto**: perda total e irreversível de dado de negócio se a VPS morrer, o disco corromper ou alguém executar `docker compose down -v` por engano. Nenhum deploy causa isso (o `deploy.sh` faz só `run --rm migrate` + `up -d` + `image prune`), mas o risco independe do deploy.
- **Registrado em**: 2026-08-06 (confirmado pelo humano ao revisar o REL-06)
- **Plano**: LP-13 — backup diário para destino externo (gera ADR sobre o destino). Enquanto não existir, fazer `pg_dump` manual antes de qualquer migração que não seja puramente aditiva.

## ~~Fuso: agenda recorta o dia em America/Sao_Paulo, dashboard ainda agrega o mês em UTC~~ (resolvido)
- **Resolvido em**: 2026-09-23 (`specs/crm-home-period-and-daily-hub`, ADR-0026) — painel e "atrasado" de cobranças (inclusive no módulo de vendas) passaram a usar o dia local; nenhuma query de `dashboard`/`sales` usa mais `CURRENT_DATE`. Provado por integração com relógio fixo às 22h locais. Histórico abaixo.
- **O quê**: o ADR-0018 fixou `APP_TIME_ZONE = America/Sao_Paulo` para os recortes da agenda (calculados em TS e passados ao SQL como bounds UTC), mas o dashboard (ADR-0014) continua usando `date_trunc('month', now())` e `CURRENT_DATE`, que dependem do `TimeZone` da sessão Postgres.
- **Impacto**: duas semânticas de "hoje"/"este mês" convivendo. Na prática, a virada de mês do dashboard acontece ~21h BRT do dia anterior, enquanto a agenda vira à meia-noite local. Nenhum número fica errado dentro da própria feature; a confusão é conceitual e aparece na borda.
- **Registrado em**: 2026-08-05 (specs/crm-appointments, ADR-0018)
- **Plano**: migrar `dashboard` e o `overdue` de `receivables` para o mesmo helper de fuso (`appLocalDayRangeUtc`) num item próprio — muda números de uma feature já entregue, então precisa de decisão do humano. Enquanto não migrar, garantir `TimeZone=UTC` no Postgres de produção (plano já registrado na issue do dashboard).

## Agenda (REL-06) sem cobertura E2E; formulário e ações validados só por runtime manual
- **O quê**: o formulário de compromisso (composição data+hora→UTC, aviso de conflito, seletor cliente×lead) e as ações de transição/vínculo de venda não têm teste automatizado de UI — o Vitest da raiz só coleta `*.test.ts` em ambiente `node`.
- **Impacto**: a lógica pura foi extraída para `lib/`/`packages/shared` e **é** testada (composição de payload, fuso, URLs de WhatsApp/Google Agenda); o que fica descoberto é a fiação React: binding de Server Action, estados do seletor e renderização condicional das ações por status. Regressão aí só aparece em uso real.
- **Registrado em**: 2026-08-05 (specs/crm-appointments, QA rodada 1 — validado manualmente em runtime com build de produção)
- **Plano**: entra no REL-01 (infra Playwright), junto de login, venda e captura de lead.

## Infra de E2E ainda não existe
- **O quê**: fluxos críticos de UI (login, venda, captura de lead) ainda não têm suíte E2E (Playwright); a decisão de cobertura em `plan.md` registra E2E como pendência.
- **Impacto**: regressões de UI só são pegas por teste manual até a infra existir. **Desde o LP-06 (2026-07-17) o fluxo crítico "captura de lead" existe e está sem E2E**; **desde o CRM-01 (2026-07-17), o fluxo "login" também** — o submit real do form no browser (Server Action → Set-Cookie → redirect) e o clique em "Sair" são cobertos só por unidade dos helpers + verificação de runtime da QA (curl/guards).
- **Registrado em**: 2026-07-16 (setup do harness); atualizado 2026-07-17 (specs/crm-auth); atualizado 2026-07-20 (specs/crm-orders: telas de Pedidos — RF-07/08 — com validação manual + build até o REL-01)
- **Plano**: criar infra Playwright no REL-01, nascendo com captura de lead + login cobertos (e venda quando existir).

## Catálogo público (`/catalogo`) sem E2E permanente e com contraste abaixo do AA
- **O quê**: (1) o fluxo do catálogo (filtrar, escolher cor, adicionar, enviar pelo WhatsApp) foi validado por scripts Playwright avulsos na QA, que não ficaram no repositório; (2) a paleta da campanha "Natal Rosa" foi mantida igual à referência e tem pares de cor abaixo do AA (ex.: branco sobre dourado 2,44:1; branco sobre rosa 4,26:1).
- **Impacto**: regressão de UI no catálogo só aparece em teste manual; texto pequeno em dourado é difícil de ler para parte das clientes.
- **Registrado em**: 2026-12-03 (specs/public-catalog-cart, ADR-0029)
- **Plano**: incluir o catálogo no REL-01; o humano decide se escurece os tons (rosa, dourado e verde do botão) ou mantém. Não verificado na QA: Safari/iOS, WebView do WhatsApp, leitor de tela real e a prévia do link.

## ~~Duração da sessão duplicada em constantes independentes (api + web)~~ (resolvido)
- **O quê**: os 30 dias da sessão viviam em constantes independentes na API e no web (maxAge do cookie).
- **Resolvido em**: 2026-07-17 (specs/crm-layout, RF-08) — o maxAge do cookie é **derivado do `expiresAt`** retornado pela API no login (`sessionCookieMaxAgeSeconds`, fail-safe 0); constante removida do web; provado fim-a-fim na QA (`Set-Cookie … Max-Age=2591999`).

## Três cópias do bug de fuso na exibição de data, fora do escopo de vendas
- **O quê**: o padrão `toDatePart` (fatiar o ISO antes do `T`) devolve o dia **UTC**, não o dia local. Um instante de 21:00 em `America/Sao_Paulo` é exibido com a data do dia seguinte.
- **Onde**: `apps/web/src/components/orders/order-card.tsx`, `apps/web/src/components/leads/lead-card.tsx`, `apps/web/src/app/(crm)/crm/orders/[id]/page.tsx`.
- **Corrigido no escopo de vendas** em 2026-09-19 (`specs/retroactive-sale-date-and-deletion`, RF-07): os quatro pontos de exibição de data de venda passaram a usar `formatLocalDateBr` de `apps/web/src/lib/format.ts`, com teste de regressão. As três cópias acima ficaram fora por serem datas de outros agregados (pedido, lead) — ampliar aumentaria o diff sem servir ao objetivo da feature.
- **Custo de fechar**: baixo — o helper já existe e está testado; é trocar a chamada em cada arquivo.
- **Registrado em**: 2026-09-19 (achado da revisão neutra do CRM-13)

## ~~Comentário de `monthSalesScope` divergia do SQL~~ (resolvido)
- **O quê**: o comentário de `dashboard.repository.ts` afirmava que o recorte do mês era por `sold_at`, enquanto o SQL usava `completed_at`.
- **Resolvido em**: 2026-09-19 (`specs/retroactive-sale-date-and-deletion`, RF-15, ADR-0025) — o SQL passou a recortar por `sold_at` e o comentário foi alinhado. A divergência tinha custo real: foi ela que quase fez a spec afirmar que o faturamento do mês continuaria correto para venda retroativa a prazo, quando não continuaria.

## Coluna `consultants.monthly_goal_cents` ficou legada
- **O quê**: desde o CRM-14 a meta vive em `monthly_goals` (ADR-0027). A coluna antiga continua no schema, sem leitura nem escrita pelo código — foi mantida para o rollback de imagem funcionar sem tocar no banco.
- **Impacto**: nenhum funcional; é estado morto que confunde quem lê o schema. Num rollback, o código antigo volta a ler o valor pré-deploy (metas editadas depois se perdem — aceito no ADR-0027).
- **Registrado em**: 2026-09-23 (`specs/crm-home-period-and-daily-hub`)
- **Plano**: migração de contração (`DROP COLUMN`) num item próprio, depois que o CRM-14 estiver estável em produção e com backup externo (LP-13).

## `appLocalDateTimeToUtc` no dia de início do horário de verão (antes de 2019)
- **O quê**: no dia em que o horário de verão começava em São Paulo (meia-noite local inexistente), `appLocalDateTimeToUtc(dia, "00:00")` devolve 23:00 do dia anterior, e o comentário de `packages/shared/src/time.ts` descreve o contrário (deslocar para frente).
- **Impacto**: só filtros por **dia** que começam exatamente num desses dias (ex.: `soldFrom` em 04/11/2018) incluem uma hora da véspera. Bordas de mês e a invariante cartão = lista não são afetadas (os dois lados usam o mesmo helper). Vendas retroativas são gravadas ao meio-dia, longe da borda.
- **Registrado em**: 2026-09-23 (QA rodada 1 de `specs/crm-home-period-and-daily-hub`, SUGESTÃO)
- **Plano**: aceito por ora; corrigir o helper (e o comentário) se surgir uso de recorte de dia em datas anteriores a 2019.
- **Atualização 2026-12-22** (`specs/crm-reports`): o gatilho foi atingido — os relatórios recortam por dia desde 2015-01-01. A limitação foi declarada na spec e aceita (impacto nulo para vendas retroativas, gravadas ao meio-dia); a correção do helper segue pendente como refactor próprio.

## Regra do escopo Vendido ainda escrita em três lugares
- **O quê**: `soldScopeConditions` (`apps/api/src/db/derived-expressions.ts`) é usado por `reports` e por `metrics`/`topProducts`/`topClients` do painel, mas a mesma regra continua reescrita na função `series` de `dashboard-performance.repository.ts` (predicado inline nas CTEs `sold`/`profit`) e em `SOLD_SCOPE_STATUSES` de `sales.service.ts` (filtro `status=sold`).
- **Impacto**: mudar a definição de Vendido exige lembrar dos três pontos; o teste de reconciliação relatórios × painel só protege o primeiro.
- **Registrado em**: 2026-12-22 (specs/crm-reports, RF-27)
- **Plano**: unificar quando a regra mudar ou num refactor próprio do painel.

## Escape de `LIKE` duplicado (`escapeLikeTerm` × `escapeLikePattern`)
- **O quê**: `products.repository.ts` exporta `escapeLikeTerm`; o módulo `reports` usa `apps/api/src/lib/like-pattern.ts` (`escapeLikePattern`), com a mesma implementação. `clients.repository.ts` não escapa (BUG-001).
- **Impacto**: baixo; divergência futura entre as cópias.
- **Registrado em**: 2026-12-22 (specs/crm-reports)
- **Plano**: ao corrigir o BUG-001, migrar `products` e `clients` para o helper de `lib/`.

## Navegação por `next/link` perde cliques que só mudam a query string
- **O quê**: no Next 16.2.10 (build de produção), parte dos cliques em links que só alteram a query string não navega. Os relatórios contornam com `<a href>` (ADR-0031); o seletor de período da home, que usa `next/link`, perdeu 1 clique em 96 na mesma medição. Causa raiz não isolada.
- **Impacto**: a consultora pode precisar clicar duas vezes num atalho de período da home.
- **Registrado em**: 2026-12-22 (specs/crm-reports, Task 3.4 e QA)
- **Plano**: reavaliar ao atualizar o Next; se persistir, aplicar o mesmo contorno ao seletor da home.

## Alvos de toque menores que 44px em telas antigas do CRM
- **O quê**: nome da marca no cabeçalho, atalhos de período da home (36px) e alguns links da home (20px) ficam abaixo de 44px no mobile.
- **Impacto**: toque menos confortável no celular; não bloqueia uso.
- **Registrado em**: 2026-12-22 (specs/crm-reports, Task 3.4)
- **Plano**: ajustar numa passada de acessibilidade da home.

## O layout do CRM não protege os dados da página (render paralelo do Next)
- **O quê**: o Next renderiza a página em paralelo ao layout `(crm)`. Quando o guard do layout redireciona para `/login` ou lança erro de sessão indisponível, o payload RSC da resposta ainda pode conter os dados que a página buscou (ex.: nomes de clientes), embora nada apareça na tela.
- **Impacto**: nenhum vazamento hoje — toda página busca dados na API com o token do cookie, e a API valida o token em cada endpoint (default-deny, ADR-0012); só recebe dado quem tem token aceito naquele request. O risco é uma página futura renderizar dado sensível **sem** passar pela API autenticada, confiando no layout.
- **Registrado em**: 2026-12-22 (QA rodada 2 de `specs/crm-reports`, SUGESTÃO)
- **Plano**: regra de uso — toda página nova do CRM obtém seus dados pela API com o token; o layout é conveniência de navegação, não barreira de dados.

## Exportação de relatórios: melhorias aceitas como pendência (QA do MKT-05)
- **O quê**: (1) a planilha não declara fonte/tamanho — no LibreOffice o cabeçalho sai serifado e maior que as linhas; (2) o aviso de limite na web tem "10.000" fixo no texto em vez de formatar `REPORT_EXPORT_MAX_ROWS`; (3) a chamada da rota de download à API não tem tempo limite (os outros clients da web também não); (4) cookie de sessão com caractere ilegal em cabeçalho vira aviso de "indisponível" em vez de `/login`; (5) o aviso de erro de exportação permanece na URL depois de uma nova tentativa bem-sucedida, até a consultora mexer num filtro.
- **Impacto**: estético ou de mensagem; nenhum compromete dado ou acesso. O item 2 fica errado se o limite mudar.
- **Registrado em**: 2026-12-22 (specs/crm-reports-xlsx-export, SUGESTÕES da QA)
- **Plano**: corrigir junto da próxima mudança na exportação; o item 3 pede um padrão único de timeout para todos os clients da web.

## Exportação `.xlsx` não foi aberta no Excel real, no Google Planilhas nem no celular
- **O quê**: a verificação de runtime abriu os arquivos com leitor de `.xlsx` e LibreOffice headless; os três destinos reais da consultora não foram testados.
- **Impacto**: diferença de exibição (largura de coluna, fonte, formato de moeda) pode aparecer só nesses programas.
- **Registrado em**: 2026-12-22 (specs/crm-reports-xlsx-export)
- **Plano**: o humano abre um arquivo exportado no Excel/Planilhas/celular após o deploy e reporta o que destoar.


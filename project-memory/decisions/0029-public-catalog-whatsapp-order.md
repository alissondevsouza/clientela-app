# ADR-0029 — Catálogo público `/catalogo`: conteúdo estático, pedido só no navegador e envio pelo WhatsApp

- **Status**: Aceito
- **Data**: 2026-12-03
- **Origem**: `specs/public-catalog-cart` (LP-15), pedido do humano

## Contexto

A consultora tinha um catálogo de fim de ano ("Natal Rosa") como HTML avulso, fora do app, para mandar às clientes. O humano pediu a página dentro do app web, com o mesmo layout, carrinho e envio do pedido formatado para o WhatsApp dela. O CRM ainda não alimenta a landing (CRM-08 pendente) e os kits do catálogo são combinações sazonais, não produtos do cadastro.

## Decisão

1. **Rota pública estática `/catalogo`**, em route group próprio (`app/(catalog)/`), com fontes e paleta da campanha isoladas da landing e do CRM. Sem API, sem banco, sem autenticação.
2. **Conteúdo estático tipado** em `apps/web/src/content/gift-catalog.ts` (kits, preços em centavos, paletas, textos), no mesmo padrão do LP-05. Trocar a campanha é editar esse arquivo e as imagens em `public/catalog/`.
3. **O pedido vive só no navegador** (`localStorage`, chave versionada, validado com Zod) e **sai apenas pelo WhatsApp** (`wa.me` com mensagem formatada). Nada é enviado à API nem registrado no CRM; a página não coleta dado pessoal.
4. **O número é o `WHATSAPP_PHONE`** da env já existente (fonte única), lido em build.
5. **Regra de negócio em módulos puros** (`lib/catalog/*`) com teste de unidade; componentes validados no navegador contra o build de produção.
6. **Exceção consciente ao contraste AA** de `web.md` nesta página: a paleta da referência foi mantida sem ajuste porque o humano pediu layout idêntico. Vale só para as cores da campanha; os demais itens de acessibilidade valem.

## Alternativas consideradas

- **Kits vindos do CRM**: rejeitada agora. Exigiria modelar kit, opção de cor e preço promocional no domínio, além de API pública nova. Fica para o CRM-08 ou item próprio se a consultora quiser editar o catálogo sozinha.
- **Registrar o pedido como encomenda/lead no CRM**: rejeitada agora. Criaria um segundo endpoint público com dado pessoal (LGPD, rate limit) para algo que o WhatsApp já entrega. Evolução possível.
- **Servir o HTML de referência como arquivo estático**: rejeitada. Mantinha os bugs (dinheiro em float, modais sem acessibilidade, seleção perdida ao filtrar), o número fixo no código e ficava fora das rules do projeto.

## Consequências

- Preço ou kit novo exige mudança de código e deploy. Trocar o número de WhatsApp exige rebuild, como na landing.
- A consultora não vê no CRM os pedidos que chegam pelo catálogo; lança a venda à mão.
- O Dialog do Base UI é usado direto (sem wrapper shadcn) porque o visual dos sheets é o da referência.
- O fluxo do catálogo entra na lista de fluxos sem E2E (REL-01).
- Catálogos de outras campanhas podem reusar `lib/catalog/*` e os componentes, trocando o conteúdo.

# KHROMA CRM — Registro de Decisões e Escopo (STE-DEV)

**Versão:** 1.0  
**Data:** 2026-11-16  
**Trilha:** Sistema (S) — multiusuário, multitenant, com financeiro  
**Perfil de stack:** A (Next.js App Router + TypeScript + Prisma + PostgreSQL)

---

## 1. Brief

KHROMA é um CRM puro de licenciamento e gestão comercial para operação de serviços de segurança e automação. O sistema é acessado em cinco níveis hierárquicos: SUPORTE (operadora da plataforma), Gestor/Master (gerente de carteira comercial), Integrador (responsável técnico), Funcionário/Coordenador (equipes delegadas) e Organização consumidora (cliente final).

**Fluxo principal:** O SUPORTE licencia o Gestor, o Gestor licencia o Integrador, o Integrador habilita serviços em equipamentos da organização e vende Direitos de Uso; o vencimento gera cobrança automática no Asaas com taxa operacional de R$ 2,00 por transação do consumidor final, e o pagamento reativa o item automaticamente.

**Tenancy:** Multi-tenant. Cada Organização consumidora é um tenant isolado. Gestor e Integrador também possuem organização própria (Coordenador e Funcionário são usuários da organização do Gestor/Integrador).

**Primeira fatia vertical (Fase 3):** O Integrador cadastra uma Organização e ela aparece na carteira do Gestor — menor fluxo que atravessa os seis pilares e prova leitura hierárquica entre tenants.

---

## 2. Decisões Técnicas

| Decisão | Valor | Motivo / Referência |
|---|---|---|
| Stack | Next.js 15 App Router + TypeScript 5.7+ (strict) + Prisma 6 + PostgreSQL 16+ | Perfil A (`agent-os/standards/tech-stack.md`) |
| Gerenciador de pacotes | pnpm 9+ | R-11 |
| Identificadores expostos | UUID v4 em toda entidade com rota pública | R-39 (anti-IDOR, não sequencial) |
| Dinheiro | `Decimal(12,2)` no banco; jamais `float` | Precisão financeira |
| Datas e timestamps | UTC no banco; conversão para `America/Sao_Paulo` na apresentação | Auditoria determinística |
| Autenticação | Sessão no servidor (cookie `HttpOnly`/`Secure`), hash argon2id, lockout 5×/15 min, MFA na conta admin | R-41, SB-01 a SB-05 |
| Autorização | RBAC por permissão atômica (`license:item:create`), nunca `role === 'x'` diretamente | R-09 |
| Isolamento | RLS `AS RESTRICTIVE` por `organization_id` + policies permissivas por carteira + `executeTenantTransaction` | R-24, revisado §3.2 |
| Auditoria | `AuditLog` append-only, com `actorId`, `action`, `entityType`, `entityId`, `before`, `after`, `timestamp` UTC | R-44 |
| Exclusão | Soft delete (`deletedAt` nullable) e verbo `archive`; exclusão física só por rotina de anonimização | R-33 |
| Idioma de código | Inglês (models, funções, variáveis); UI e mensagens em pt-BR | Convenção |
| Terminologia | `UserSeat` no model; **"Direito de Uso"** em toda superfície visível (label, tooltip, coluna, relatório). **"Kit"** substitui "Combo"/"Personalização" na UI e no código (`EquipmentKit`, `isKit`), mantendo `equipment_combos`/`is_combo` no banco via `@@map`/`@map` (decisão R-25, 2026-12-08). **"Fornecedor"** (`FORNECEDOR`) substitui **"SPE"** na UI, código, docs e Prisma Client, mantendo `@map("SPE")` no enum `participation_actor` do PostgreSQL (decisão R-25, 2026-12-19) | Aditivo H + R-01 |
| Decomposição dos services | Um arquivo = um papel, por sub-domínio funcional (nenhum service acima de ~410 linhas) | R-03; `legado.md` §3 (Strangler) |
| Baseline de refatoração | Testes de caracterização por serviço antes da 1ª alteração; suíte inteira verde antes e depois de cada fatia | R-15; `legado.md` §1 |
| Migração sem fachada | O consumidor migra na mesma fatia que move a função; nenhum barrel temporário | Decisão do Dev Solo (2026-11-22); evita código morto transitório (R-48) |
| Kernel transversal | `src/server/audit.ts` (`recordAudit`) e `src/server/persistence-errors.ts` (`isUniqueConstraintError`) são a fonte única | R-01, R-44 |

---

## 3. Arquitetura e Segurança

### 3.1 Módulos (fatia vertical por capacidade)

```
src/modules/
├── hierarchy/      # SUPORTE, Gestor, Coordenador, Integrador, Funcionário, Delegação, custódia
├── leads/          # Caixa de entrada, triagem, atribuição, conversão
├── catalog/        # Serviços, Planos, Perfis, Medidores, Políticas de inadimplência
├── contracts/      # Painel do Integrador: contas de consumidor, ativos (fato gerador), liga/desliga, vencimento
├── assets/         # Organização, Unidade, Usuário/Pessoa Física, Equipamento, Compatibilidade
├── licensing/      # Licença, Item, Escopo, Saldo, Contrato, UserSeat
├── billing/        # Cobrança do consumidor (3 ciclos D-33), taxa R$ 2,00, fechamento (D-16), webhook Asaas, acesso (D-21)
├── access/         # Cálculo do Acesso Efetivo (7 condições)
├── distribution/   # Apuração e distribuição (Sprint I): base = licenças quitadas, lotes por produto, extrato do Gestor
├── service-desk/   # Ticket/Atendimento, Substituição de Integrador, transferência de carteira
├── audit/          # AuditLog, relatórios de conformidade e segurança
└── signals/        # OperationalSignal (schema preparado, endpoint futuro)
```

**Serviços por sub-domínio (decomposição de 2026-11-22, R-03):** os três arquivos monolíticos foram partida por sub-domínio funcional, sem fachada. Consumidores apontam direto para o sub-domínio.

```
src/modules/catalog/server/            src/modules/billing/server/
├── catalog-read.ts            (47)   ├── access-state.ts           (146)
├── product-service.ts        (118)   ├── amount.ts                   (8)
├── product-full-service.ts   (365)   ├── asaas-webhook-service.ts  (200)
├── company-service.ts        (410)   ├── billing-panel.ts           (50)
├── product-link-service.ts   (132)   ├── closing-report-service.ts (220)
├── license-price-service.ts   (78)   ├── consumer-charge-service.ts(404)
├── participation-service.ts  (236)   ├── faturable.ts               (85)
└── delinquency-policy-service.ts (85) ├── integrator-scope.ts       (12)
                                       └── support-billing.ts        (42)

src/app/painel/configuracoes/actions/  src/server/ (kernel)
├── product-actions.ts        (118)   ├── audit.ts          (recordAudit canônico)
├── company-actions.ts        (136)   └── persistence-errors.ts (P2002 → conflito)
├── participation-actions.ts  (86)
├── policy-actions.ts         (30)
├── link-actions.ts           (54)
├── price-actions.ts          (31)
└── form-fields.ts            (11)
```

`catalog-service.ts`, `billing-service.ts` e `configuracoes/actions.ts` foram **removidos**; nenhum import antigo permanece.

### 3.2 RLS e visibilidade hierárquica

A visibilidade opera em **dois eixos**: tenant (`organization_id`) e carteira (`managerId`, `integratorId`, `actor_org_id`). Cada eixo tem sua própria política permissiva, e a ausência de contexto nega tudo.

**Contexto de sessão** — três variáveis, todas com escopo de transação via `set_config(nome, valor, true)`. Escopo de sessão (`SET`) é proibido: um pooler em modo transaction troca a conexão entre transações e vazaria contexto para outro cliente.

| Variável | Conteúdo |
|---|---|
| `app.current_organization_id` | UUID da organização do ator (vazio em `AUTH`) |
| `app.current_actor_id` | UUID do usuário autenticado (vazio em `AUTH`) |
| `app.current_scope` | `SUPORTE` \| `GESTOR` \| `INTEGRADOR` \| `CONSUMIDOR` \| `AUTH` |

Toda comparação usa `NULLIF(current_setting('app.x', true), '')::uuid`. Sem isso, contexto vazio levantaria erro de cast e abortaria a query; com `NULLIF`, a comparação resulta `NULL`, que é falsa — negação silenciosa em vez de falha de servidor.

**Caminhos de acesso (políticas permissivas):**

1. **Tenant** — `organization_id = app.current_organization_id`. Vale para leitura e escrita. Inclui `consumer_accounts` e `contract_items` (painel do Integrador: cada integrador enxerga só as suas contas — Sprints C/D).
2. **Carteira do Gestor** — `manager_id = app.current_actor_id` com `app.current_scope = 'GESTOR'`.
3. **Carteira do Integrador** — `integrator_id = app.current_actor_id` com `app.current_scope = 'INTEGRADOR'`.
4. **Global SUPORTE** — `app.current_scope = 'SUPORTE'`, incluindo carteira em custódia.
5. **Catálogo do SUPORTE** — tabelas de configuração globais (`products`, `responsible_companies`, `product_company_links`, `license_prices`, `product_participations`, `delinquency_policies`): escrita somente em `SUPORTE`; `products` tem `SELECT` para parceiros autenticados (`config:read`, Sprint B §6.1) e `license_prices` tem `SELECT` adicional para `INTEGRADOR` (o integrador paga esse valor ao SUPORTE e apura o faturamento do seu painel — Sprints C/D). As demais não são lidas por parceiros.
6. **SYSTEM** — `app.current_scope = 'SYSTEM'` (sem sessão, `executeSystemTransaction`): webhook Asaas e rotinas preguiçosas de bloqueio/liberação de acesso (Sprint F). Alcança `charges`, `charge_items`, `closing_reports`, `closing_report_lines`, `asaas_events`, `operational_fee_entries`, `access_blocks` (políticas `*_system_all`) e leitura de `delinquency_policies` (prazo do bloqueio). O ator é o SISTEMA: `AuditLog.actorId` nulo. `distribution_runs` e `distribution_lines` têm as mesmas políticas `*_system_all` por simetria com as demais tabelas de negócio, mas hoje a apuração é sempre disparada pelo SUPORTE.
7. **Extrato do Gestor (ator de distribuição)** — `actor_org_id = app.current_organization_id` em `distribution_lines`, com `SELECT` nos `distribution_runs` que contêm alguma linha própria (subconsulta `EXISTS`). É o único caminho de leitura do parceiro nessas tabelas: o Gestor vê só as parcelas da sua carteira regional; o SUPORTE tem `ALL` pela via global e o integrador nenhuma política (não é ator de distribuição, §6.7 do escopo).

**Escopo `AUTH`** — caminho estreito usado por login, logout e validação de sessão, quando ainda não existe ator. Alcança somente:

| Tabela | Operação permitida |
|---|---|
| `users` | `SELECT` (leitura de credencial e de papel) |
| `sessions` | `ALL` (emissão, validação por token, revogação) |
| `login_attempts` | `ALL` (registro da tentativa) |

`users` é `SELECT`-only em `AUTH`: papel e organização nunca são gravados nesse escopo. Fora dele, o titular também só lê o próprio registro — `users_self_read` é `SELECT`-only, para que ninguém altere o próprio `role` ou `organizationId`.

**Tabelas de geolocalização (F38).** `geolocation_policy_configs` (SUPORTE `ALL`; `SELECT` para `SUPORTE`, `GESTOR`, `INTEGRADOR`, `SYSTEM`), `installation_locations` (SUPORTE `ALL`, `SYSTEM` `SELECT`, `INTEGRADOR` — inclui `FUNCIONARIO` — `ALL` no tenant, `GESTOR` apenas `SELECT` via carteira em `organizations.manager_id`), e `location_subdivisions`, `installation_points`, `location_checkins`, `location_checkin_items` (SUPORTE `ALL`, `INTEGRADOR` `ALL` no tenant, **zero policies para `GESTOR`** por segurança física — negação silenciosa com `FORCE ROW LEVEL SECURITY`). `location_checkins` não armazena `latitude`/`longitude` (minimização LGPD).

**Tabelas Asaas próprio do integrador (F39).** `integrator_asaas_accounts` e `integrator_asaas_customers` têm `ENABLE` + `FORCE ROW LEVEL SECURITY` e checam explicitamente `users.role` via `app.current_actor_id` (além de `app.current_scope`), porque `scopeFromRole` mapeia `FUNCIONARIO`→`INTEGRADOR`, `COORDENADOR`→`GESTOR` e `ESTOQUISTA`→`SUPORTE`. Em `integrator_asaas_accounts`: `INTEGRADOR` (`ALL` no tenant), `GESTOR` (`ALL` via `organizations.manager_id` em `USING` e `WITH CHECK`), `SUPORTE` (`ALL`) e `SYSTEM` (`ALL`). Em `integrator_asaas_customers`: `INTEGRADOR`, `SUPORTE` e `SYSTEM`. As policies de leitura do `GESTOR` em `charges_gestor_portfolio`, `charge_items_gestor_portfolio` e `audit_logs_gestor_integrators_read` excluem o canal `INTEGRADOR_ASAAS` e as 7 ações `*_INTEGRADOR_ASAAS_*` para impedir vazamento de `Charge.totalAmount` ao Gestor. Para o painel de saúde financeira do Gestor, a função SQL `list_gestor_charge_health` (`20261220213500_f40_gestor_charge_health_fn`) expõe apenas contagens e estados agregados sem vazar valores financeiros individuais.

**Tabelas append-only.** `audit_logs` e `consent_records` têm apenas políticas de `INSERT` e `SELECT`, mais `REVOKE UPDATE, DELETE ... FROM PUBLIC` na migration. Em qualquer escopo, alteração afeta zero linhas.

**Desvio documentado:** `// ste-exception R-24` — o padrão canônico da STE-DEV assume um único caminho de acesso por tabela; este sistema possui sete caminhos de negócio mais um caminho de autenticação, por design.

**Denormalização deliberada:** `integratorId` e `managerId` nas tabelas de carteira (`Organization`, `Contract`, `License`, `Charge`, `Ticket`) para evitar subconsulta por linha e manter performance em listagens.

### 3.3 Custódia de carteira

Gestor possui ciclo de vida: `ACTIVE`, `SUSPENDED`, `DEPARTED`, `IN_CUSTODY`. Ao marcar `DEPARTED`, a carteira inteira entra em custódia do SUPORTE — sem recadastrar organização, Integrador, contrato, licença, histórico financeiro ou atendimento. A transferência para novo Gestor é evento separado, com aprovação e `AuditLog` (`before`/`after`).

### 3.4 Segurança de aplicação (checklist SB)

| Item | Status | Evidência / Implementação |
|---|:-:|---|
| SB-01 MFA admin | ⏳ | Campo `mfaSecretEncrypted`/`mfaEnabled` no schema; enrollment e verificação entram na F2. SUPORTE nasce com `mfaEnabled = false` e deve habilitar no primeiro acesso |
| SB-02 Lockout | ✅ | 5 tentativas em 15 minutos (`MAX_FAILED_ATTEMPTS`/`LOCKOUT_WINDOW_MS`), domínio puro testado; histórico em `LoginAttempt` |
| SB-03 Hash de senha | ✅ | argon2id (memoryCost 19456, timeCost 2, parallelism 1) via `@node-rs/argon2` |
| SB-04 Sessão segura | ✅ | Cookie `HttpOnly`/`Secure`/`SameSite=Strict`, TTL 30 min, token opaco de 32 bytes com apenas o SHA-256 no banco |
| SB-05 Logout revoga | ✅ | `revokeSessionByTokenHash` grava `revokedAt` no servidor antes de limpar o cookie |
| SB-06 RLS multitenant | ✅ | Políticas em §3.2, com `ENABLE` e `FORCE ROW LEVEL SECURITY` |
| SB-13 CORS | ✅ | Allowlist via `CORS_ALLOWED_ORIGINS`; middleware rejeita escrita com `Origin` não listada |
| SB-12 Anti-XSS | ⏳ | Sanitização de exportação (prefixo em fórmulas) entra na F6, junto com os relatórios |
| SB-14 Rate limit | ✅ | Janela deslizante em memória (Map) com evicção rígida FIFO (`MAX_BUCKETS = 1_000`): `login` e `sensitive` 10/min, `global` 100/min. Store externo descartado por decisão arquitetural (24/12/2026) |
| SB-18 Backup | ⏳ | Restore testado antes do primeiro deploy em produção (F7) |
| SB-19 Audit trail | ✅ | `AuditLog` append-only, com `correlationId`, `before`/`after` e `UPDATE`/`DELETE` revogados |
| SB-22 Segredos | ✅ | `.env.example` só com nomes; nenhum literal no código; cofre a definir |
| SB-23 Ambientes | ⏳ | Dev (local), Staging (preview), Prod — a validar |
| SB-24 SCA | ✅ | `pnpm audit --audit-level=high` (`audit:security`), exigido no CI |

### 3.5 Auditoria de scripts e dívida aceita (`script_audit`)

Registro R-45. Cada dívida abaixo é conhecida, tem fase de quitação e não é silenciosa.

| # | Dívida | Origem | Quitação |
|---|---|---|---|
| A1 | MFA do SUPORTE não implementado (schema pronto) | F1 | F2 |
| A2 | Sanitização de exportação (CSV/XLSX) não implementada | F1 | F6 |
| A3 | Identidade visual definitiva (substituição opcional dos `.woff2` da Axiforma se adquiridos) | Decisão D1 | ✅ Aplicada em 2026-12-18 (tokens KHROMA + `Plus Jakarta Sans` + `JetBrains Mono`) |
| A4 | Sem `prisma/seed.ts` em execução automatizada | F1 | F7 (seed em pipeline de provisionamento) |
| A5 | Textos legais são rascunho | F1 | Revisão jurídica antes de produção |
| A6 | Rate limiter em memória (Map) com evicção rígida FIFO (`MAX_BUCKETS = 1_000`) | F1 | ✅ Mantido em memória por decisão (store externo descartado em 24/12/2026) |

### 3.6 Rollback (R-26)

**Migration:** toda migration da F1 é aditiva (cria tabelas, enums e políticas). O rollback seguro é `prisma migrate resolve --rolled-back` seguido de restore do snapshot anterior; nenhuma migration existente é editada depois de aplicada.

**Deploy de aplicação:** imagem anterior mantida pronta; voltar é trocar a referência e reiniciar o processo. Alvo: **menos de 5 minutos** entre a decisão e o tráfego na versão anterior.

**Dado:** nenhuma operação de negócio usa `DELETE` físico. `archive` (soft delete) é reversível por natureza; anonimização é irreversível e exige aprovação explícita.

**Critério de ensaio:** o rollback é cronometrado em ambiente de ensaio antes do primeiro deploy em produção (F7).

**Controle de versão (atualizado em 2026-12-23):** o projeto possui repositório Git ativo (`main`), permitindo commits atômicos e rollback por `git revert` além da suíte de caracterização, `tsc --noEmit`, `eslint` e `next build`.

---

## 4. Conformidade (checklist CF)

| Item | Status | Evidência / Declaração |
|---|:-:|---|
| CF-05 Finalidade | ✅ | Cada campo em `docs/glossario.md` com finalidade e base legal declaradas |
| CF-06 Retenção | ✅ | Prazo por dado no glossário; retenção fiscal de 5 anos para cobrança |
| CF-07 Direitos do titular | ⏳ | Acesso e exclusão via fluxo autenticado com RBAC e rate limit — Fase 6 |
| CF-08 Identificação | ⏳ | Rodapé com razão social, CNPJ, endereço e contato — pendente dados do controlador |
| CF-09 Incidente | ⏳ | Runbook de comunicação à ANPD em até 3 dias úteis — a documentar antes de Prod |
| CF-11 Operadores | ⏳ | Asaas, provedor de e-mail (a definir), hospedagem Vercel — contratos a anexar |
| CF-12 Encarregado | ⏳ | Nome e canal a declarar |
| CF-13 a CF-16 Cobrança | ✅ | Webhook com verificação bidirecional, idempotência, reativação automática |
| CF-18 Depoimentos | N/A | Não há depoimentos de clientes no CRM |
| CF-20 Licenças | ✅ | Todas as dependências FOSS com licença MIT/Apache-2.0; inventário em `package.json` |

---

## 5. Escopo de Regras

Esta seção registra regras SHOULD que o projeto **não** aplica, com justificativa. Regras MUST violadas exigem `// ste-exception R-XX` no código.

| ID | Regra | Aplicável? | Justificativa |
|---|---|:-:|---|
| R-24 | RLS `AS RESTRICTIVE` + `executeTenantTransaction` | ⚠️ com desvio | Sete caminhos de acesso (tenant, carteira Gestor, carteira Integrador, global SUPORTE, catálogo do SUPORTE, SYSTEM/webhook, extrato do Gestor na distribuição). Desvio documentado em §3.2 |
| R-37 | Versionamento de API | ❌ | Cliente único (CRM próprio); sem múltiplos consumidores externos. Se vier integração futura, versionar então |
| R-47 | Controle de race conditions | ✅ parcial | Optimistic lock (`version`) em `Contract`, `License`; pessimistic lock (`FOR UPDATE`) em `LicenseItem.quantity` ao atribuir `UserSeat` |
| `legado.md` §5 | Fatias de refatoração com no máximo 3 arquivos | ⚠️ com desvio | Mover a função exigiu migrar o consumidor e o teste na mesma fatia (4–5 arquivos). Mantido 1 sub-domínio por iteração, com suíte 100% verde antes e depois de cada uma |

---

## 6. Fora do Escopo (Aditivo A.2 — Zero Imagem)

Fica expressamente vedada e excluída qualquer funcionalidade voltada à captura, transmissão, processamento, exibição, streaming, gravação ou armazenamento de imagens — estáticas (fotos, capturas de LPR/biometria facial) ou dinâmicas (vídeos de vigilância, videoporteiros, circuitos fechados).

O CRM registra exclusivamente o **estado lógico/operacional** dos dispositivos (`ONLINE`, `OFFLINE`, `ERROR`, `ACCESS_GRANTED`). Sinais operacionais são recebidos via integração com sistema externo dedicado (feature futura, não bloqueia implementação).

**Validação de borda:** `OperationalSignal.payload` rejeita qualquer campo `url`, `frame`, `thumbnail`, `imageData` ou `videoData` — teste de contrato obrigatório.

---

## 7. Features Futuras (não bloqueantes)

- Chaves/credenciais técnicas (#12)
- Módulo de distribuição do flag `isDistributor`
- Transferência financeira efetiva de repasse a parceiros (cálculo e registro implementados)
- Endpoint `/api/signals` de ingestão de sinais operacionais
- Endpoint de ingestão de leads da landing page
- Recriar `recordAcceptance` (registro de aceite de documento, LGPD) quando houver tela de consentimento — removido por zero uso em 2026-11-22
- Reavaliar `enqueueOutboxEvent` (outbox) e `prune` (rate limit) — removidos por zero uso em 2026-11-22
- 5ª aba "Cruzamento" / visão consolidada de reposição em `/painel/equipamentos` (Nível 3, com ação direta de reposição pré-preenchida; Níveis 1 e 2 entregues em 2026-12-10)
- Coluna `Product.category` no schema Prisma + CRUD em `/painel/configuracoes` para substituir o mapa estático `service-category-rules.ts` quando o catálogo de serviços for editável pelo Suporte

---

## 8. Pendências Pré-Produção

1. **Modelo de assinatura no Asaas:** recorrência automática vs. cobrança manual por ciclo (pré-condição de F4/F5).
2. **Identidade visual:** logotipo, paleta e tipografia KHROMA (tokens provisórios na F1, troca posterior sem redesign).
3. **Dados do controlador:** razão social, CNPJ, endereço, encarregado/canal (CF-08, CF-12).
4. **Contratos de operadores:** Asaas, e-mail, hospedagem (CF-11).
5. **Runbook de incidente:** comunicação à ANPD (CF-09).
6. **Subconta recebedora no Asaas:** habilitação de split de R$ 2,00 para conta SUPORTE (pendência de infraestrutura, não de código).
7. **Allowlist de CORS (R-42, SB-13):** declarar as origens permitidas — é o único aviso restante do `scripts/verificar.sh`.
8. **Revisão do expurgo R-48 (2026-11-22):** `recordAcceptance`, `enqueueOutboxEvent`, `prune`, `newCorrelationId`, `cookieName` e `prismaForMaintenance` foram apagados por zero uso (produção **e** testes). Confirmar com o Dev Solo antes de qualquer feature que os reintroduza.
9. **Suítes de caracterização grandes:** `catalog-services` (≈1 400 l) e `billing-services` (≈1 170 l) candidatas a divisão por sub-domínio (`legado.md` §6.4); 9 avisos `max-lines-per-function` em componentes de UI.
10. **Git:** ✅ Repositório Git ativo em `main` (resolvido; pendência histórica de §3.6 encerrada em 2026-12-23).
11. **Rate Limiting (SB-14):** ✅ Mantido em memória com janela deslizante e evicção FIFO (`MAX_BUCKETS = 1_000`); store distribuído externo descartado por decisão do projeto em 2026-12-24.
12. **Renomeio "Combo" → "Kit" (2026-12-08, R-26):** padronizada a terminologia para **"Kit"** na UI e no código (`EquipmentKit`, `isKit`), sem alteração física no banco (`@@map`/`@map` preservados). Em `audit_logs`, não houve backfill: registros antigos (`CREATE_EQUIPMENT_COMBO`, `REPLACE_COMBO_EQUIPMENT`, `EquipmentCombo`) convivem com novos (`CREATE_EQUIPMENT_KIT`, `REPLACE_KIT_EQUIPMENT`, `EquipmentKit`) e são formatados em `/painel/auditoria` via `audit-labels.ts`. `src/design-system/copy/terms.ts` removido por R-48 (`chore(clean)`).
13. **Margem do Integrador & Kit Incremental (2026-12-10, R-09/R-24/R-26/R-50):** margem `%`, panorama financeiro (`AccountFinancialOverview`, `AssetPriceSummary`), lista desduplicada de ativos/remessas e composer inline sempre expandido (`AccountAssetComposer` com `appendToEquipmentKit` para evoluir kits existentes sem criar duplicatas) unificados em `/painel/consumidores/[accountId]` via `getIntegratorAccountDetail` e `integrator-margin-upsert-service.ts` exclusivamente para `INTEGRADOR` (guardado por `margin:read`, sem acesso a `FUNCIONARIO`, `SUPORTE`, `GESTOR`, `COORDENADOR`, `ESTOQUISTA`); `/painel/margin`, `/api/margin/*` e `LinkAssetModal` removidos (R-48). Índices únicos parciais + policy `DELETE` em `20261210180000_integrator_margin_constraints_and_rls`.
14. **Trava Comercial na 1ª Inserção de Ativos (2026-12-10, R-24/R-25/R-50):** o cadastro do primeiro kit, equipamento ou serviço em uma conta de consumidor grava `due_day_locked_at` em `consumer_accounts` e persiste `margin_percent` + `include_products_in_margin` na tabela 1:1 isolada `integrator_account_margin_defaults` (com `FORCE RLS` exclusivo para `INTEGRADOR`, preservando sigilo comercial perante `SUPORTE`/`GESTOR`) via `integrator-account-terms-service.ts`. Inserções seguintes herdam esses termos do servidor ignorando overrides do cliente, e `updateDueDay` retorna `ConflictError` enquanto travado; a remoção de todos os ativos não-CRM sem cobranças não canceladas destrava automaticamente via `integrator-account-terms-unlock.ts` (`20261210210000_integrator_account_commercial_terms_lock`).
15. **Serviços por Equipamento no Kit, Migração RMA & Vencimento Fixo no Cadastro (2026-12-10, R-24/R-25):** no compositor de Kit (`EquipmentKitForm` / `KitEquipmentEditor`), cada equipamento define suas próprias licenças de serviço (`parentItemId = equipment.id`, `equipmentKitId = kit.id`, via `equipment-kit-member-services.ts`), com expansão individual de unidades na tela antes de salvar (`expandDraftUnits`), mantendo a Licença básica CRM como única licença compartilhada da conta. A substituição de equipamento em kit (`replaceKitEquipment`) migra automaticamente os serviços compatíveis via `equipment-rma-services-migration.ts`; desligar um serviço filho não desativa o `EquipmentInventory` do equipamento pai; e `+ Adicionar Serviços` suporta seleção múltipla de equipamentos pulando duplicatas (`contract-item-add-services-helper.ts`). O dia de vencimento (`dueDay`) passa a ser definido exclusivamente no cadastro do cliente (`ConsumerCreateModal` / `LeadConvertModal`), exibido somente leitura nos cards (`DueDaySelector.tsx`) e com remoção de `updateDueDayAction` / `consumer-account-due-day-service.ts` (R-48).
16. **Unificação de `/painel/estoque` em Rastreio por Série (2026-12-15, R-03/R-10/R-26/R-48/R-50):** as 4 abas antigas (`StockManagementTabs`) foram unificadas em uma tela única (`StockUnifiedView`) centrada na série individual (`EquipmentInventory`), com KPIs clicáveis, filtros unificados, paginação server-side exata via CTE SQL parametrizada (`stock-tracking-list-repository.ts` + `stock-tracking-hydrate-repository.ts`, ≤ 5 queries constantes), atualização sob demanda via botão `Atualizar` (sem polling automático), drawer 360° da série (`StockSerialDrawer`) e gavetas operacionais (`StockOperationsDrawer` alimentadas por `listCentralAvailableStock`). Índice aditivo `contract_items_serial_number_deleted_at_idx` criado em `20261215095000_contract_item_serial_index`. Arquivos obsoletos das abas antigas expurgados (R-48).
17. **Serviços Básicos Faturáveis Múltiplos & Separação da Licença CRM `KMC-0101` (2026-12-17, R-07/R-10/R-26/R-32/R-44/R-50):** cada hardware aceita múltiplos serviços básicos obrigatórios (`ProductServiceLink.kind = 'OBRIGATORIO'`, `baseServiceIds`), validados no servidor contra serviços ativos não-hardware e não-CRM (`syncProductHardwareServices`) com rastreabilidade `before`/`after` no `AuditLog`. Os básicos são criados automaticamente como `ContractItem` faturáveis filhos nos fluxos de ativo avulso, ativo inicial (`contractTermMonths` da conta), criação/adição em kit (bloqueando duplicação com serviço compartilhado existente) e RMA (via `syncRmaEquipmentServices` em consulta única de compatibilidade). A licença única da conta foi separada para `KMC-0101` (`CRM_ACCOUNT_SERVICE_CODE`), mantendo `KMS-0101` como Personalização de APP; migrations `20261217123000_move_crm_account_license_to_kmc` (atenção: em ambientes com `FORCE RLS` sem papel `BYPASSRLS`, executar com role privilegiada) e `20261217170000_sync_billable_basic_service_links` (idempotente para vínculos `OBRIGATORIO`). Divergência conhecida do `eslint.config.mjs` local frente à referência STE-DEV 3.4.1 (`eslint-plugin-jsx-a11y`, `ConditionalExpression`/`TryStatement` em testes e `'data'` em `id-denylist`) registrada para alinhamento futuro.
18. **Identidade Visual KHROMA 60/30/10, Hallmark App Screens & UX por Perfil (2026-12-18, R-03/R-09/R-12/R-13):** aplicada a proporção oficial 60/30/10 em `tokens.css` (Violeta `#7564CF`, Lilás `#EA84F2`, Dourado `#E8C8A2`, Bronze `#89553A`, sombras zeradas, moldura uniforme 1px), gerados SVGs oficiais em `public/brand/` (`khroma-symbol-outline.svg`, `khroma-logo-light.svg`, `khroma-logo-dark.svg`), fontes `Plus Jakarta Sans` + `JetBrains Mono` via `next/font/google` (compatíveis com CSP `font-src 'self'`, com slot para `'Axiforma'`), e primitivos `KhromaBrandMark`, `KhromaIconCircle` e `KhromaChevron`. Refatorados o chrome unificado (sidebar 30%, header com `PainelAccountMenu` neutro, ajuste mobile do Estoquista e capa `/entrar`), navegação estrita por RBAC em `sidebar-role-nav-sections.ts` (removendo rotas bloqueadas de `COORDENADOR` e `/painel/equipe` de `FUNCIONARIO`), overviews dedicados por perfil em `/painel` (`SuporteOverview`, `GestorOverview`, `CoordenadorOverview`, `IntegratorOverview`, `FuncionarioOverview` via `painel-overview-loader.ts`), tela de detalhe `/painel/consumidores/[accountId]` sem cards aninhados nem blocos de status ocupando grande área, e saneamento de 13 containers grandes + labels `uppercase tracking-*` e emojis em TSX.
19. **Otimização de Performance de Carregamento (2026-12-19, R-03/R-09/R-15/R-24/R-40/R-42/R-49/R-50/R-51):**
    - **Baseline (F0b):** alinhados 2 testes pré-existentes (`gestor-portfolio-read.test.ts` e `billing-03-generateBatchConsumerCharges.test.ts`) para fechar suíte 100% verde antes da refatoração (R-15).
    - **Infra & Pooler (F1, R-40):** confirmado na Vercel `gru1` (`sa-east-1`, alinhado com Neon) e **Fluid Compute** ativo; criado `vercel.json` (`regions: ["gru1"]`) e atualizado `.env.example` com `connection_limit=5&pool_timeout=10` na `DATABASE_URL` do pooler PgBouncer.
    - **Redução de round-trips (F2, R-09/R-24/R-50):** `applyContext` em `src/server/tenant-transaction.ts` consolidado em 1 único `$executeRaw` com CTE `MATERIALIZED` para `INTEGRADOR` (sem tocar no escopo `AUTH`); criado `request-acceptance-cache.ts` (`React.cache` chaveado por `sessionId:userId`, apenas aprovações) integrado a `acceptance-guard.ts`; criado `painel-bootstrap-service.ts` (`getCachedPainelBootstrap`) unificando `PainelLayout` de 3→2 transações (1 `AUTH` + 1 tenant via `'session:read-own'` com `assertAuthorized` explícito de `'organization:read'`/`'compliance:accept'`, preservando `<AcceptanceGate>` e mantendo `getOrganizationHeaderInfo` para `/painel/distribuicao`).
    - **Streaming (F3, R-49):** adicionados `src/app/academy/loading.tsx`, skeletons de dimensão fixa e `<Suspense>` envolvendo `EquipamentosContent` e `FaturamentoContent`.
    - **Consolidação multi-transação (F4, R-09/R-50):** criados `loadIntegratorEquipmentPageData` (`/painel/equipamentos`: 6→1 transação validando 4 permissões RBAC) e `loadFaturamentoPageData` (`/painel/faturamento`: 5→1 transação para `SUPORTE` / 2→1 para demais, validando `billing:read`, `closing:generate`, `closing:dispute:resolve`), com `closing-batch-preview-mapper.ts` extraído para manter R-03 (≤ 100 linhas).
    - **Paginação & `take` (F5.2, R-50):** limites adicionados em `distribution-panel-read-service.ts` (100/200/500), `comodato-admin-read.ts` (200), `closing-batch-preview-service.ts` (500) e `closing-dispute-read-service.ts` (200).
    - **Estratégia SSG/SSR & CSP (F5.1, R-42/R-46/R-51):** removidos `cookies()` e `headers()` de `src/app/layout.tsx` (`THEME_INIT_SCRIPT` autorizado via `THEME_INIT_SCRIPT_SHA256` validado por teste). `/termos` e `/privacidade` renderizadas como `○ Static` (trade-off: `script-src 'self' 'unsafe-inline'` exclusivamente nessas 2 rotas somente-leitura, pois o Next.js 15 emite scripts inline `self.__next_f.push(...)` sem nonce em HTML estático). `/entrar`, `/academy/*`, `/` e `/painel/*` mantidas como `ƒ Dynamic` com CSP estrita por nonce (zero `unsafe-inline` em produção).
    - **Protocolo de medição pós-deploy (R-51):** `curl -w "%{time_starttransfer}\n" -o /dev/null -s -H "Cookie: <sessao>" https://<dominio>/<rota>` em `N=10` requisições warm para `/painel`, `/painel/equipamentos`, `/painel/consumidores`, `/painel/faturamento` e `/entrar`.
20. **Central de Notificações In-App (2026-12-21, R-03/R-09/R-24/R-25/R-39/R-50):**
    - **Modelo e RLS:** 3 tabelas aditivas (`notifications`, `notification_recipients`, `notification_preferences`) com índice único parcial `(organization_id, dedupe_key) WHERE resolved_at IS NULL` e `FORCE ROW LEVEL SECURITY` isolando leitura/escrita por `user_id = app.current_actor_id` (sem colisão de `scope`). Funções SQL `emit_notification_in_tx` e `resolve_notifications_in_tx` (`20261221100000_notifications_center` e `20261221110000_notifications_operator_target`, com suporte a `target_org_id NULL` → `OPERADORA`) compatíveis com `FORCE RLS` sem `BYPASSRLS` e `REVOKE ALL ... FROM anon, authenticated`.
    - **Perfis e sigilo (F39 / R-25):** `ESTOQUISTA` e consumidor final ficam fora da central (sem `notification:read`/`notification:manage`, `EstoquistaHeader.tsx` intacto). `FUNCIONARIO` excluído explicitamente de todos os tipos financeiros. `GESTOR`/`COORDENADOR` nunca recebem valores cobrados pelo integrador nem dados de `INTEGRADOR_ASAAS`. `ASAAS_EVENT_ANOMALY` é `AVISO` na V1; `LOCATION_SLA_EXPIRED` cobre SLA de 48h ao `SUPORTE`; `EQUIPMENT_RECEIPT_CONFIRMED` é `AVISO` ao Gestor.
    - **Canal, prazos e retenção:** apenas in-app (sem e-mail/push). Zero Vercel Cron e zero jobs Asaas: prazos, faixas de atraso (`1–30`, `31–60`, `>60` dias), parcelas sem link/vencidas, SLA 48h e locais vencidos são verificados sob demanda pelo botão **Atualizar** (`syncDeadlineNotifications`, rate limit `sensitive`). Retenção visual de 30 dias para avisos lidos; silenciamento permitido somente para `AVISO` (nunca `PENDENCIA`).
    - **UI e performance:** contagem inicial carregada em `loadPainelBootstrap` (0 round-trips extras), polling de 60s em `GET /api/notifications/unread-count` (pausa com `document.hidden` e `401`/`403`) e paginação por cursor (30/máx. 100) em `/painel/notificacoes`. Exceção R-33: notificações são transitórias e não usam `deletedAt`.
21. **Hardening de Segurança, SEO e Performance de Estoque (2026-12-22 → 2026-12-23, R-03/R-10/R-38/R-42/R-45/R-50):**
    - **Segurança & dependências (`9cfbe91`, `9a6e2d1`):** hardening de endpoints (`/api/leads/ingest`, `/api/lookup/cep`, `/api/lookup/cnpj`), ajustes de rate limit e segredos, upgrade para Vitest 4 e override `minimatch: ^11.0.8` resolvendo avisos de auditoria.
    - **SEO / bloqueio de indexação (`bb8d283`):** header `X-Robots-Tag` em `next.config.ts` e `src/app/robots.ts` bloqueando indexação pública do CRM.
    - **Performance de estoque (`1bad33b`, EGM):** migration aditiva `20261223120000_stock_performance_indexes` (índices compostos e parciais `WHERE` em `equipment_inventories`, `equipment_requests`, `equipment_request_fulfillments`, `comodato_charge_inventories` e `contract_items`, aplicada em `khroma_db`, `khroma_db_test` e `neondb`), pushdown de filtros em `scoped_inventories` e omissão condicional de `license_agg` (`stock-tracking-*`), pushdown em `equipment-map-repository.ts`, consolidação de comodato em `loadIntegratorEquipmentPageData` (2→1 tx tenant), `Promise.all` em `SuporteDistribuicaoSection`, limites `take` seguros, `updateMany` na transição `ENVIADO → RECEBIMENTO_PARCIAL` da PO e `createManyAndReturn` em pedidos em lote.
    - **Pendência LGPD preservada (`docs/archive/plano-asaas-integrador.md:518`):** atualizar `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` em `docs/juridico/` com o papel da Khroma na integração técnica com a conta Asaas própria do integrador (`INTEGRADOR_ASAAS`) e a retenção de `Charge.totalAmount`/`AuditLog`.
    - **Higienização `docs/` (2026-12-23):** 8 planos/escopos históricos movidos para `docs/archive/` via `git mv`; criado índice `docs/README.md`. Schema atual: **67 models**, **50 enums**, **78 migrations**.
22. **Otimização de Carregamento de Listas — Rodada EGM (2026-12-24, `f263433`, R-03/R-10/R-15/R-26/R-49/R-50):**
    - **Queries & round-trips:** `AuditoriaPage` carrega listas sob demanda por aba mantendo `countAuditLogs` leve nas abas inativas (P1); `Promise.all` eliminou waterfalls em `/painel/leads` e `/painel/rotas-ddd` (P2) e dentro de `querySuporteHierarchyData` / `queryGestorHierarchyData` em `hierarchy-tree-repository.ts` (P3); criado `notification-page-read-service.ts` consolidando `/painel/notificacoes` de 3→1 transação tenant (P4).
    - **Payload & catálogo:** adicionado `crmPriceOnly: true` em `listIntegratorPanel` para `/painel/consumidores` buscar apenas 1 produto (`CRM_APP_SERVICE_CODE`) em vez de 200, preservando `toPanelDto`, badges e totais em `[accountId]` (P7).
    - **Streaming & perceived performance:** criado `ListPageSkeleton` compartilhado e 9 `loading.tsx` granulares (`consumidores`, `gestores`, `integradores`, `leads`, `meus-leads`, `auditoria`, `notificacoes`, `apuracao`, `contestacoes`) (P8).
    - **Índice aditivo P6:** migration `20261224193000_outbox_xeqmate_signal_index` (`outbox_events_xeqmate_created_at_idx` parcial `WHERE target_system = 'XEQMATE'`), aplicada com sucesso em `khroma_db`, `khroma_db_test` e `neondb` (**86 migrations** totais).
    - **Carteira do Gestor (P5):** `gestor-portfolio-mapper.ts` extraído (R-03) e paginação server-side real implementada em `listGestorPortfolioConsumers` (`page`, `pageSize` padrão 50 / máx. 200, `count` + `groupBy` por integrador para manter totais reais nos cards) com busca server-side `?busca=` e `<PortfolioPagination />` em `/painel/integradores`.
    - **Baseline R-15:** alinhados 3 mocks pré-existentes ao contrato `documentEncrypted`/`responsibleCpfEncrypted` (`gestor-portfolio-read.test.ts`, `integrator-asaas-charge-service.test.ts`, `consumer-account-update-service.test.ts`).
    - **Nota operacional Prisma:** `prisma migrate dev` reportou checksum alterado pós-aplicação em 4 migrations históricas (`20261209120000`, `20261210070000`, `20261217170000`, `20261220110000`); não resetar o banco local — aplicar migrations novas via `pnpm db:deploy`, `pnpm db:test:migrate` e `pnpm db:deploy:remote`.
23. **Hardening RLS/LGPD, Arquitetura & Resiliência (2026-12-23 → 2026-12-24, `eee2b99`→`317f48e` + `67f5f9c`, R-03/R-09/R-10/R-24/R-26/R-38/R-50):**
    - **RLS & segurança:** `ddd_routes` RLS (`20261224111000_ddd_routes_rls`), substituição de policies `FOR ALL` legadas por least-privilege por comando (`20261224143000`, `20261224170000`, `1e3c354`, `8f7ee72`), hardening de funções RLS/APIs/webhooks/route guards (`b94e7d2`), row locks e comparação em centavos nos webhooks (`78f5987`), lead cross-tenant `403` e `useModalA11y` em 5 dialogs (`313a082`, `4276f52`).
    - **Banco & LGPD:** 3 FKs convertidas de `Cascade`→`Restrict` + 25 índices (`20261224150000`, `f2d8ddd`), índices únicos parciais (`20261224160000`, `d50167d`), migração de leitores para `documentEncrypted` (`b47b818`) e drop definitivo das colunas plaintext `document` e `responsible_cpf` de `consumer_accounts` (`20261224180000`, `74889ab`).
    - **Arquitetura, qualidade & build:** remoção de `@prisma/client` do domínio e da UI (`e5ae2f5`, `df0e4cd`, `fd75425`), eliminação de todos os ciclos e violações de `pnpm deps:check` (`1492f8c`→`9afb4c1`), conversão de throws genéricos em `AppError` semântico no módulo `equipment` (`d21d0d5`, `317f48e`), cobertura global ≥ 80% (`07b85d0`), e guard de tipagem `?? []` em `/painel/integradores` para `pnpm run build` (`67f5f9c`).

---

## 9. Matriz de Cadastro (quem cadastra quem)

| Entidade criada | SUPORTE | Gestor | Coordenador | Integrador | Funcionário |
|---|:-:|:-:|:-:|:-:|:-:|
| Gestor (Master) | ✅ exclusivo | — | — | — | — |
| Coordenador | ✅ | ✅ | — | — | — |
| Integrador | ✅ | ✅ | — | — | — |
| Funcionário | ✅ | — | — | ✅ | — |
| Organização consumidora | ✅ | — | — | ✅ | ✅ (se delegado) |
| Perfil / Permissão / Catálogo | ✅ exclusivo | — | — | — | — |
| Regra de repasse | ✅ exclusivo | — | — | — | — |
| Parâmetros de inadimplência | ✅ exclusivo | — | — | — | — |
| Distribuição de lead | ✅ exclusivo | — | — | — | — |

---

## 10. Taxa Operacional (consolidação final)

**Unidade de incidência:** transação de pagamento do consumidor final liquidada pelo Asaas.

| Cenário | Cobrança no Asaas | Pagador | Taxa |
|---|:-:|:-:|:-:|
| `paymentFlow: DIRETO` — consumidor paga boleto/PIX/cartão gerado pelo CRM | Sim | Consumidor final | **R$ 2,00** |
| `paymentFlow: VIA_INTEGRADOR` — integrador cobra por meios próprios | Sim (B2B) | Integrador | **R$ 0,00** |
| B2B — Gestor↔Integrador, licenciamento para revenda | Sim | Integrador | **R$ 0,00** |

Valor fixo e imutável: R$ 299,00 ou R$ 1.234,00, a taxa é R$ 2,00. Não é percentual, não varia por meio de pagamento, não entra na base de repasse (D.3/D.5).

**Reemissão:** nova cobrança gera nova taxa; cancelamento antes do pagamento estorna via `OperationalFeeEntry` compensatório (registro append-only, nunca `DELETE` nem mutação de `operationalFee`).

**Split Asaas:** configurado apenas no fluxo `DIRETO`; no `VIA_INTEGRADOR` a taxa é zero por definição.

---

## 11. Ordem de Implementação

| Fase | Status | Entrega |
|---|:-:|---|
| F1 Fundação | ✅ | Scaffold, tokens, Prisma singleton, `executeTenantTransaction`, `assertAuthorized`, envelope, logger, auth, CORS, páginas legais |
| F2 Identidade e hierarquia | ✅ | SUPORTE, Gestor, Coordenador, Integrador, Funcionário, Delegação, custódia |
| F2b Leads | ⏳ | `Lead`, triagem, atribuição, conversão |
| F3 Ativos e serviços | ⏳ | Organização, Unidade, Usuário, Equipamento, Serviço, Habilitação, `OperationalSignal` |
| F4 Licenciamento e acesso | ⏳ | Licença, Item, Escopo, Medidor, Pagador, Saldo, `UserSeat`, 7 condições |
| F5 Comercial | ⏳ | Asaas, `Charge`, webhook, inadimplência, repasse |
| F6 Operação | ⏳ | Ticket, Substituição, transferência, relatórios |
| F7 Entrega | ⏳ | DoD, backup, `script_audit`, rollback |

---

**Última atualização:** 2026-12-24  
**Próxima revisão:** ao concluir revisão jurídica pré-produção (F7)

---

## 12. Exceções e Integrações Registradas (R-24, R-26, R-42)

- **Exceção R-24 (`cep_coordinates`)**: tabela global de cache de coordenadas por CEP (`cep` `CHAR(8)`), sem dado pessoal e sem RLS, populada sob demanda pelo módulo `equipment`.
- **Geocodificação (`CepGeocodeProvider`)**: envia exclusivamente os 8 dígitos do CEP para `https://brasilapi.com.br/api/cep/v2/{cep}` (cache positivo 90 dias, negativo 7 dias, sem cache em erro transitório). Interface desacoplada para futura substituição por API paga.
- **CSP (`src/middleware.ts`)**: `img-src` libera `https://tile.openstreetmap.org` exclusivamente para renderização de tiles do mapa Leaflet em `/painel/simulador`, mantendo `connect-src 'self'`. Tiles centralizados em `MAP_TILE_CONFIG` para futura migração para API paga.

---

## 13. F40 & F41 — Demanda Consolidada / Compras e Serviços Somente em Câmeras (2026-12-21)

### 13.1 F40 — Demanda Consolidada, Pedidos ao Fornecedor e Fluxo Contínuo
- **Nova aba `'demand'` (`Demanda & Compras`)** dentro de `/painel/distribuicao` (Rastreio Unificado de Estoque & Equipamentos, lazy-loaded, exclusiva para `SUPORTE`).
- **Novos modelos & RLS (`20261222000000_f40_purchase_orders_and_demand_allocations`)**: `PurchaseOrder`, `PurchaseOrderLine`, `DemandAllocation` (1 linha por unidade) com `ENABLE` + `FORCE ROW LEVEL SECURITY` exclusivo para `SUPORTE`/`SYSTEM`; `EquipmentBatch.purchaseOrderId`/`purchaseOrderLineId` (1 lote por linha/produto); `EquipmentInventory.reservedForRequestId` (reserva de recebimento no Gestor usando o RLS existente); índice único parcial `product_company_links (product_id) WHERE valid_to IS NULL`.
- **RBAC**: nova permissão `equipment:purchase-order:manage` (somente `SUPORTE`).
- **Sigilo ao fornecedor & PII**: exportação CSV lê apenas `PurchaseOrder` + `PurchaseOrderLine` + `Product(code, name)` com neutralização anti-fórmula (R-46). No scanner, `SUPORTE` vê `Gestor / Integrador / Cliente` enquanto `ESTOQUISTA` vê apenas rótulo operacional sem PII (`Reservado — Pedido REQ-XXXX`).
- **Correções**: cancelamento/recusa de kit escalado só reabre `originRequestId` sem irmãos pendentes/em trânsito (`hasPendingKitEscalation`); recebimento no Gestor reserva seriais recebidos para `originRequestId`; cancelamento realoca estoque reservado em FIFO via `executeSystemTransaction`; `createProductLink` garante 1:1 vigente e audita o fornecedor encerrado.

### 13.2 F41 — Serviços Complementares Somente em Câmeras & Fim da Duplicidade
- **Decisões R-25 registradas**:
  - Somente hardware de categoria `CAMERA` (Khroma ou terceiro) recebe serviços complementares; Totem com câmera embutida não recebe serviço (câmera entra como item próprio do kit).
  - `KMC-0101` (CRM) permanece obrigatório e cobrado para todas as contas ativas, inclusive contas apenas com hardware em comodato (`eligible-license-items.ts` corrigido).
  - `KMS-0101` (Personalização de APP) é exclusivo de nível de conta (**máximo 1× por `ConsumerAccount`**), contratável avulso inclusive por clientes apenas de Painel/Totem, e proibido em câmera ou kit.
- **Schema & limpeza (`20261222010000_f41_hardware_category_and_camera_only_services`)**: `enum HardwareCategory`, `Product.hardwareCategory`, `ContractItem.thirdPartyCategory` (backfill determinístico + remoção idempotente de links não-câmera e `KMS-0101`).
- **Comodato avulso**: `standalone-hardware-comodato-service.ts` emite `ComodatoCharge` sem depender de serviço ligado; `comodato-hardware-activation-service.ts` ativa o `ContractItem` (com gate GPS) na quitação manual ou webhook Asaas.
- **Duplicidades fechadas**: serviço avulso duplicado na conta, serviço compartilhado do kit vs membro, e bypass irrestrito de equipamento de terceiro.
- **Diagnóstico somente leitura**: `scripts/diagnose-non-camera-services.ts` lista contratos existentes com serviços em não-câmeras (faturados vs não faturados).

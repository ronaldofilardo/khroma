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

Estrutura real de `src/modules/` (**14 módulos**; detalhes e entrypoints reais nos Peanuts `src/modules/<módulo>/README.md` e no [`ONBOARDING.md`](./ONBOARDING.md)):

```
src/modules/
├── auth/           # Login, sessão, lockout 5×/15 min e MFA                          [Peanut]
├── billing/        # Cobrança do consumidor, Asaas, taxa R$ 2,00, fechamento e acesso  [Peanut]
├── catalog/        # Serviços, planos, preços, empresas/fornecedores e políticas       [Peanut]
├── compliance/     # Termos, aceites eletrônicos, retenção e privacidade LGPD          [Peanut]
├── contracts/      # Contas de consumidor, itens contratados, licenças e vencimentos   [Peanut]
├── distribution/   # Apuração e lotes de distribuição de repasses por produto          [Peanut]
├── equipment/      # Inventário S/N, rastreio, kits, compatibilidade e saúde F40       [Peanut]
├── error-reports/  # Reporte de erro do usuário (sem imagem, LGPD)                     [Peanut]
├── hierarchy/      # SUPORTE, Gestor, Coordenador, Integrador, Funcionário e carteira  [Peanut]
├── leads/          # Caixa de entrada, ingestão, triagem e conversão de leads          [Peanut]
├── locations/      # Cidades, regiões, unidades e visualização em mapa (Leaflet)       [Peanut]
├── notifications/  # Notificações internas, alertas e despacho                         [Peanut]
├── onboarding/     # Primeiro acesso e cadastros iniciais                              [Peanut]
└── outbox/         # Fila transacional (outbox_events) para processamento assíncrono   [Peanut]
```

> **Nota histórica (R-03):** os monolitos antigos (`catalog-service.ts`, `billing-service.ts`, `configuracoes/actions.ts` e posteriormente `consumer-charge-service.ts`) foram decompostos em serviços menores por sub-domínio, sem fachada/barrel temporário. O kernel transversal fica em `src/server/` (`tenant-transaction.ts`, `authorize.ts`, `audit.ts`, `persistence-errors.ts`, `rate-limit-pg.ts`, `rate-limit.ts`, `catalog-cache.ts`, `global-config-cache.ts`, `session-store.ts`, `session-token.ts`, `authenticate.ts`). Os entrypoints reais de cada módulo estão documentados no respectivo `README.md` (Peanut).

### 3.2 RLS e visibilidade hierárquica

A visibilidade opera em **dois eixos**: tenant (`organization_id`) e carteira (`managerId`, `integratorId`, `actor_org_id`). Cada eixo tem sua própria política permissiva, e a ausência de contexto nega tudo.

**Contexto de sessão** — cinco variáveis (sendo `app.current_manager_id` preenchida automaticamente quando `scope === 'INTEGRADOR'` e `app.current_equipment_batch_id` definida pelo fluxo de scanner após selecionar o lote), todas com escopo de transação via `set_config(nome, valor, true)`. Escopo de sessão (`SET`) é proibido: um pooler em modo transaction troca a conexão entre transações e vazaria contexto para outro cliente.

| Variável | Conteúdo |
|---|---|
| `app.current_organization_id` | UUID da organização do ator (vazio em `AUTH`) |
| `app.current_actor_id` | UUID do usuário autenticado (vazio em `AUTH`) |
| `app.current_scope` | `SUPORTE` \| `ESTOQUISTA` \| `GESTOR` \| `COORDENADOR` \| `INTEGRADOR` \| `CONSUMIDOR` \| `PROCESSADOR` \| `AUTH` \| `SYSTEM` |
| `app.current_manager_id` | UUID do `manager_id` da organização (preenchido quando `scope === 'INTEGRADOR'`; vazio nos demais) |
| `app.current_equipment_batch_id` | UUID do lote selecionado no scanner; vazio em transações sem fluxo de estoque |

Toda comparação usa `NULLIF(current_setting('app.x', true), '')::uuid`. Sem isso, contexto vazio levantaria erro de cast e abortaria a query; com `NULLIF`, a comparação resulta `NULL`, que é falsa — negação silenciosa em vez de falha de servidor.

**Caminhos de acesso (políticas permissivas):**

1. **Tenant** — `organization_id = app.current_organization_id`. Vale para leitura e escrita. Inclui `consumer_accounts` e `contract_items` (painel do Integrador: cada integrador enxerga só as suas contas — Sprints C/D).
2. **Carteira do Gestor** — `manager_id = app.current_actor_id` com `app.current_scope = 'GESTOR'`.
3. **Carteira do Integrador** — `integrator_id = app.current_actor_id` com `app.current_scope = 'INTEGRADOR'`.
4. **Global SUPORTE** — `app.current_scope = 'SUPORTE'`, incluindo carteira em custódia.
5. **Catálogo do SUPORTE** — tabelas de configuração globais (`products`, `responsible_companies`, `product_company_links`, `license_prices`, `product_participations`, `delinquency_policies`): escrita somente em `SUPORTE`; `products` tem `SELECT` para parceiros autenticados (`config:read`, Sprint B §6.1) e `license_prices` tem `SELECT` adicional para `INTEGRADOR` (o integrador paga esse valor ao SUPORTE e apura o faturamento do seu painel — Sprints C/D). As demais não são lidas por parceiros.
6. **SYSTEM** — `app.current_scope = 'SYSTEM'` (sem sessão, `executeSystemTransaction`): webhook Asaas e rotinas preguiçosas de bloqueio/liberação de acesso (Sprint F). Alcança `charges`, `charge_items`, `closing_reports`, `closing_report_lines`, `asaas_events`, `operational_fee_entries`, `access_blocks` (políticas `*_system_all`) e leitura de `delinquency_policies` (prazo do bloqueio). O ator é o SISTEMA: `AuditLog.actorId` nulo. `distribution_runs` e `distribution_lines` têm as mesmas políticas `*_system_all` por simetria com as demais tabelas de negócio, mas hoje a apuração é sempre disparada pelo SUPORTE.
7. **Extrato do Gestor (ator de distribuição)** — `actor_org_id = app.current_organization_id` em `distribution_lines`, com `SELECT` nos `distribution_runs` que contêm alguma linha própria (subconsulta `EXISTS`). É o único caminho de leitura do parceiro nessas tabelas: o Gestor vê só as parcelas da sua carteira regional; o SUPORTE tem `ALL` pela via global e o integrador nenhuma política (não é ator de distribuição, §6.7 do escopo).
8. **Processador (XEQMATE — `20261229011000_add_processador_role_rls`, `20261230225500_p0_account_vs_item_revoke_signal`, `20261230231000_p1_processor_items_and_notify_scope`)** — escopo `PROCESSADOR` sem `SELECT` direto em `consumer_accounts`, `contract_items`, `charges`, `comodato_charges` ou `comodato_installments`. Lê apenas projeções operacionais não-sensíveis via funções SQL controladas (`list_processor_signal_accounts`, `list_processor_account_items_overview`, `list_processor_outbox_signals`) e possui `INSERT` restrito em `outbox_events` (`target_system = 'XEQMATE'`) e `audit_logs`.
9. **Estoquista (`20261230090000_role_scoped_rls`, `20261230100000_role_scoped_rls_write_guards`, `20261230110000_stock_batch_read_scope`, `20261230120000_stock_batch_completion_visibility`)** — escopo próprio, sem herdar o global SUPORTE. Restringe leitura a organização e sessão próprias, catálogo mínimo, lotes de recebimento (inclusive o lote concluído na transação atual) e registros relacionados ao lote selecionado; escrita limitada ao recebimento/estorno de inventário e às atualizações de progresso do pedido/alocação. O contexto `app.current_equipment_batch_id` é transacional e é definido pelo servidor no fluxo do scanner.
10. **Coordenador (`20261230090000_role_scoped_rls`, `20261231100000_f41_gestor_rls_hardening`)** — escopo próprio de leitura regional de organizações, leads, eventos e rotas DDD da sua carteira, além de leitura em `legal_documents`/`legal_document_versions` e `INSERT` em `audit_logs`. Não herda as escritas de GESTOR; `AS RESTRICTIVE` bloqueia leituras fora da allowlist e operações de escrita de negócio. Permanecem apenas mudanças pessoais de sessão, notificações e aceite legal.
11. **Hardening B2B/RLS do Gestor (`20261231100000_f41_gestor_rls_hardening`, `20261231110000_f42_gestor_charge_health_split_and_timestamps`, `20261231120000_f43_gestor_proactive_notification_types`, verificado em `scripts/test-rls-gestor-hardening.mjs`)** — `GESTOR` pode inserir usuários `INTEGRADOR` em orgs `PARCEIRA` da carteira, revogar sessões de `COORDENADOR`, gerenciar `integrator_asaas_customers` da carteira e ler hardware/pedidos da carteira (`equipment_requests`, `equipment_request_fulfillments`, `equipment_movements`, `equipment_dispatch_documents`, `equipment_batches`) mesmo quando não-distribuidor; fica bloqueado de `DELETE` em `organizations`, `equipment_inventories` e `integrator_asaas_accounts` (policies `FOR ALL` substituídas) e protegido por trigger de coluna em `contract_items` (`guard_contract_items_gestor_update`); comodato acompanha `organizations.manager_id` ao vivo; `list_gestor_charge_health` expõe parcelas split e timestamps sem vazar valores monetários B2C.
12. **Sincronização RBAC↔RLS, integridade e padronização de schema (`20270101223000_f44_rls_role_sync_and_hardening`, `20270101223500_f44b_fix_function_search_path`, `20270101224000_f44c_charge_index_exclude_servico_split`, `20270101231000_f45_integrity_fks_and_indexes`, `20270102000000_f46_schema_standardization`)** — separa `FUNCIONARIO` em escopo próprio (`app.current_scope = 'FUNCIONARIO'`), aplica guards `AS RESTRICTIVE` e triggers de coluna (`guard_users_self_onboarding_update`, `guard_users_role_change`, `guard_contract_items_funcionario_update`), ativa `ENABLE`/`FORCE ROW LEVEL SECURITY` em `rate_limit_buckets` (`consume_rate_limit_bucket` `SECURITY DEFINER`), libera `SELECT` de carteira ao `GESTOR` em `location_subdivisions` e `installation_points` (Decisão 7B), revoga `EXECUTE` de `PUBLIC` nas funções SQL internas, adiciona FKs/checks/índices parciais de integridade e padroniza `VARCHAR` e enums de domínio (`person_type`, `distribution_line_invoice_status`, `closing_dispute_reason_code`, `integrator_asaas_environment`). Verificado em `scripts/test-rls-role-scopes.mjs` (38 assertions) e `scripts/test-rls-gestor-hardening.mjs` (33 assertions).

**Escopo `AUTH`** — caminho estreito usado por login, logout e validação de sessão, quando ainda não existe ator. Alcança somente:

| Tabela | Operação permitida |
|---|---|
| `users` | `SELECT` (leitura de credencial e de papel) |
| `sessions` | `ALL` (emissão, validação por token, revogação) |
| `login_attempts` | `ALL` (registro da tentativa) |

`users` é `SELECT`-only em `AUTH`: papel e organização nunca são gravados nesse escopo. Fora dele, o titular também só lê o próprio registro — `users_self_read` é `SELECT`-only, para que ninguém altere o próprio `role` ou `organizationId`.

**Tabelas de geolocalização (F38).** `geolocation_policy_configs` (SUPORTE `ALL`; `SELECT` para `SUPORTE`, `GESTOR`, `INTEGRADOR`, `SYSTEM`), `installation_locations` (SUPORTE `ALL`, `SYSTEM` `SELECT`, `INTEGRADOR` — inclui `FUNCIONARIO` — `ALL` no tenant, `GESTOR` apenas `SELECT` via carteira em `organizations.manager_id`), `location_subdivisions` e `installation_points` (SUPORTE `ALL`, `INTEGRADOR` `ALL` no tenant e `GESTOR` `SELECT` de carteira conforme Decisão 7B — `f44`), e `location_checkins`, `location_checkin_items` (SUPORTE `ALL`, `INTEGRADOR` `ALL` no tenant, sem policies para `GESTOR` por segurança física — negação silenciosa com `FORCE ROW LEVEL SECURITY`). `location_checkins` não armazena `latitude`/`longitude` (minimização LGPD).

**Tabelas Asaas próprio do integrador (F39).** `integrator_asaas_accounts` e `integrator_asaas_customers` têm `ENABLE` + `FORCE ROW LEVEL SECURITY` e checam explicitamente `users.role` via `app.current_actor_id` (além de `app.current_scope`). A partir da `f44`, `scopeFromRole` mapeia `FUNCIONARIO`→`FUNCIONARIO`, `COORDENADOR`→`COORDENADOR` e `ESTOQUISTA`→`ESTOQUISTA`, cada qual com escopo próprio. Em `integrator_asaas_accounts`: `INTEGRADOR` (`ALL` no tenant), `GESTOR` (`ALL` via `organizations.manager_id` em `USING` e `WITH CHECK`), `SUPORTE` (`ALL`) e `SYSTEM` (`ALL`). Em `integrator_asaas_customers`: `INTEGRADOR`, `SUPORTE` e `SYSTEM`. As policies de leitura do `GESTOR` em `charges_gestor_portfolio`, `charge_items_gestor_portfolio` e `audit_logs_gestor_integrators_read` excluem o canal `INTEGRADOR_ASAAS` e as 7 ações `*_INTEGRADOR_ASAAS_*` para impedir vazamento de `Charge.totalAmount` ao Gestor. Para o painel de saúde financeira do Gestor, a função SQL `list_gestor_charge_health` (`20261220213500_f40_gestor_charge_health_fn`) expõe apenas contagens e estados agregados sem vazar valores financeiros individuais.

**Tabelas append-only.** `audit_logs` e `consent_records` têm apenas políticas de `INSERT` e `SELECT`, mais `REVOKE UPDATE, DELETE ... FROM PUBLIC` na migration. Em qualquer escopo, alteração afeta zero linhas.

**Desvio documentado:** `// ste-exception R-24` — o padrão canônico da STE-DEV assume um único caminho de acesso por tabela; este sistema possui múltiplos caminhos de negócio (tenant, carteiras, `SUPORTE`, `ESTOQUISTA`, `PROCESSADOR`, `COORDENADOR`, `SYSTEM`, distribuição) mais o caminho `AUTH`, e caches globais não-PII (`catalog-cache.ts` e `global-config-cache.ts`, `unstable_cache` 120s via `executeSystemTransaction` após `assertAuthorized`), por design.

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
| SB-14 Rate limit | ✅ | Persistência atômica em PostgreSQL (`rate_limit_buckets` / `consume_rate_limit_bucket`, `20261225222500_rate_limit_buckets`) nas rotas críticas em serverless multi-instância (login, ingestão de leads, reporte de erro, webhooks, entitlement e lookups); falha do armazenamento é fail-closed (`503`), sem fallback local em produção |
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
| A4 | Sem `prisma/seed.ts` em execução automatizada | F1 | F7 (seed em pipeline de provisionamento; `scripts/seed-processor.ts` criado para bootstrap do `PROCESSADOR`) |
| A5 | Textos legais são rascunho | F1 | Revisão jurídica antes de produção |
| A6 | Rate limiter PostgreSQL compartilhado; memória apenas para uso local/testes | F1 | ✅ Persistência atômica nas rotas críticas; fail-closed se o armazenamento falhar |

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
2. **Identidade visual:** ✅ Aplicada em 2026-12-18 (tokens KHROMA + `Plus Jakarta Sans` + `JetBrains Mono`, ver §3.5 A3).
3. **Dados do controlador:** razão social, CNPJ, endereço, encarregado/canal (CF-08, CF-12).
4. **Contratos de operadores:** Asaas, e-mail, hospedagem (CF-11).
5. **Runbook de incidente:** comunicação à ANPD (CF-09).
6. **Subconta recebedora no Asaas:** habilitação de split de R$ 2,00 para conta SUPORTE (pendência de infraestrutura, não de código).
7. **Allowlist de CORS (R-42, SB-13):** declarar as origens permitidas — é o único aviso restante do `scripts/verificar.sh`.
8. **Revisão do expurgo R-48 (2026-11-22):** `recordAcceptance`, `enqueueOutboxEvent`, `prune`, `newCorrelationId`, `cookieName` e `prismaForMaintenance` foram apagados por zero uso (produção **e** testes). Confirmar com o Dev Solo antes de qualquer feature que os reintroduza.
9. **Suítes de caracterização e lint:** `catalog-services` e `billing-services` já foram divididas em arquivos temáticos por sub-domínio; `pnpm lint` fecha com **0 erros e 0 avisos** (`f44`–`f46`).
10. **Git:** ✅ Repositório Git ativo em `main` (resolvido; pendência histórica de §3.6 encerrada em 2026-12-23).
11. **Rate Limiting (SB-14):** ✅ PostgreSQL compartilhado e atômico (`rate_limit_buckets` / `consume_rate_limit_bucket`, `20261225222500_rate_limit_buckets`) em login, leads, reporte de erro, webhooks, entitlement e lookups; falha central retorna `503` sem fallback local em produção. `rate-limit.ts` fica para uso local/testes.
12. **Pendência LGPD (`INTEGRADOR_ASAAS`):** atualizar `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` em `docs/juridico/` com o papel da Khroma na integração técnica com a conta Asaas própria do integrador e retenção de `Charge.totalAmount`/`AuditLog`.
13. **Histórico de entregas (`§8.12–§8.24`):** movido para [archive/changelog-entregas.md](./archive/changelog-entregas.md) em 2026-12-26 para manter este **Hay** enxuto. Contagens vigentes do schema em [README.md](./README.md).

---

## 9. Matriz de Cadastro (quem cadastra quem)

| Entidade criada | SUPORTE | Estoquista | Processador | Gestor | Coordenador | Integrador | Funcionário |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Gestor (Master) | ✅ exclusivo | — | — | — | — | — | — |
| Coordenador | ✅ | — | — | ✅ | — | — | — |
| Integrador | ✅ | — | — | ✅ | — | — | — |
| Funcionário | ✅ | — | — | — | — | ✅ | — |
| Estoquista | ✅ exclusivo | — | — | — | — | — | — |
| Processador | ✅ exclusivo | — | — | — | — | — | — |
| Organização consumidora | ✅ | — | — | — | — | ✅ | ✅ (se delegado) |
| Perfil / Permissão / Catálogo | ✅ exclusivo | — | — | — | — | — | — |
| Regra de repasse | ✅ exclusivo | — | — | — | — | — | — |
| Parâmetros de inadimplência | ✅ exclusivo | — | — | — | — | — | — |
| Distribuição de lead | ✅ exclusivo | — | — | — | — | — | — |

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
| F2b Leads | ✅ | `Lead`, ingestão `/api/leads/ingest`, roteamento DDD, triagem, atribuição e conversão |
| F3 Ativos e serviços | ✅ | Organização, Unidade, Equipamento/Rastreio por série, Catálogo, F38 Geolocalização, F40 Demanda & Compras, F41 Categorias de hardware e `OperationalSignal` |
| F4 Licenciamento e acesso | ✅ | Licença, Item, Escopo, Medidor, Pagador, Saldo, `UserSeat` (**Direito de Uso**), 7 condições e `KMC-0101`/`KMS-0101` |
| F5 Comercial | ✅ | Asaas (plataforma + F39 conta própria do integrador), `Charge`, webhook idempotente, Saúde Financeira do Gestor, inadimplência e distribuição |
| F6 Operação | ✅ | Central de notificações in-app, reporte de erro Zero Imagem, Visão Consolidada, transferência de carteira, auditoria e exportações CSV |
| F7 Entrega | ⏳ | Revisão jurídica (`docs/juridico/`), MFA admin (`SB-01`), backup/restore testado (`SB-18`), WAF/runbooks pré-produção |

---

**Última atualização:** 2027-01-02  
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

# Esquema do Banco de Dados — KHROMA CRM
**Matriz de Acesso por Tabela (RLS + Permissões)**  
Versão: 1.4 | Data: 2026-12-31 | Base: `prisma/schema.prisma` (contagens vigentes em [README.md](./README.md)) + `ste-dev.md` §3.2

> **Evoluções 2026-12-29 → 2026-12-31 (`20261229011000` → `20261231120000`):**
> - **Papel `PROCESSADOR` & Sinal XEQMATE (`20261229011000`, `20261230225500`, `20261230231000`):** `UserRole` inclui `PROCESSADOR`; funções SQL controladas `list_processor_signal_accounts(INTEGER)` (separa revogação de item único de corte de conta) e `list_processor_account_items_overview(UUID[])` com `REVOKE ALL` de `anon`/`authenticated`; `emit_notification_in_tx` inclui escopo `PROCESSADOR` e exclui `ESTOQUISTA`/`PROCESSADOR` como destinatários.
> - **Escopos `ESTOQUISTA` & `COORDENADOR` + Gestão de Usuários (`20261230090000`–`20261230190000`):** `users.documentEncrypted`/`documentHash`, `app.current_equipment_batch_id` transacional, `role_scope_update_guard` (`AS RESTRICTIVE FOR UPDATE`), escopos dedicados sem herança de `SUPORTE` ou `GESTOR`.
> - **Índices de Auditoria, Outbox & Throttle de Sessão (`20261231000000_audit_indexes_and_outbox_jsonb`, `c58aa2f`):** `login_attempts_user_id_idx`, `legal_acceptances_version_id_idx`, `legal_acceptances_user_id_version_id_idx`, `product_participations_company_id_idx`, `leads_status_idx`, `closing_report_disputes_complement_charge_id_idx`, `integrator_margin_configs_product_id_idx`, `integrator_margin_service_items_product_id_idx`, `equipment_requests_combo_camera_product_id_idx`, `notification_recipients_user_id_created_at_id_idx`, `outbox_events_created_at_idx`, índice parcial JSONB `outbox_events_xeqmate_account_created_idx` (`WHERE target_system = 'XEQMATE'`) e `users_document_hash_key` parcial (`WHERE deleted_at IS NULL`).
> - **Hardening RLS & Privacidade B2B do Gestor (`20261231100000`–`20261231120000` — `f41–f43`):**
>   - `f41`: `users_manager_portfolio_insert`, `sessions_org_admin_team_read`/`_revoke`, remoção de `FOR ALL` em `organizations`, `equipment_inventories`, `integrator_asaas_accounts` e `comodato_charge_inventories`, trigger de coluna `guard_contract_items_gestor_update()`, `manager_id` ao vivo em `comodato_*`, `SELECT` de carteira em `equipment_*` para `GESTOR`, `integrator_asaas_customers_gestor_portfolio_select`/`_delete`, e `COORDENADOR` em `legal_*`/`audit_logs`.
>   - `f42`: `list_gestor_charge_health(UUID[])` sem filtro `split = 'UNICO'`, expondo `split`, `boleto_sent_at` e `integrator_reported_paid_at` (sem valores monetários B2C); índice único parcial `distribution_invoices_period_actor_org_id_invoice_number_uidx`.
>   - `f43`: 4 novos valores em `NotificationType` (`GESTOR_FIRST_LICENSE_ACTIVITY`, `GESTOR_COMODATO_PAYMENT_REPORTED`, `GESTOR_PORTFOLIO_EQUIPMENT_ALERT`, `GESTOR_LOCATION_SLA_ALERT`).

> **Evolução 2026-12-25 (`20261225222500_rate_limit_buckets`):**
> - Tabela global `rate_limit_buckets` (`key` `VARCHAR(180)` PK, `hits`, `window_ends_at`, `updated_at`, índice em `window_ends_at`) e função atômica `public.consume_rate_limit_bucket(p_key, p_limit, p_window_ms)` (a aplicação grava HMAC-SHA256 da chave lógica com `RATE_LIMIT_KEY_SECRET`; dado pseudonimizado, sem RLS — exceção operacional R-24 para rate limit serverless multi-instância; acessada com casts explícitos para Prisma em `src/server/rate-limit-pg.ts`).

> **Evoluções recentes (2026-12-08 → 2026-12-24):**
> - **F38 (Geolocalização em duas camadas):** `GeolocationPolicyConfig`, `InstallationLocation`, `LocationSubdivision`, `InstallationPoint`, `LocationCheckin`, `LocationCheckinItem` e cache global `CepCoordinate` (exceção R-24 sem RLS).
> - **F39 (Asaas próprio do integrador):** `IntegratorAsaasAccount` e `IntegratorAsaasCustomer` com `FORCE RLS` checando `users.role` e exclusão de `INTEGRADOR_ASAAS` nas policies do `GESTOR`.
> - **Saúde Financeira do Gestor:** função SQL `list_gestor_charge_health` (`20261220213500_f40_gestor_charge_health_fn`) com agregados sem expor `Charge.totalAmount`.
> - **F40 (Demanda & Compras):** `PurchaseOrder`, `PurchaseOrderLine`, `DemandAllocation`, `EquipmentBatch.purchaseOrderId`/`purchaseOrderLineId` e `EquipmentInventory.reservedForRequestId`.
> - **F41 (Categorias de Hardware):** enum `HardwareCategory`, `Product.hardwareCategory`, `ContractItem.thirdPartyCategory` (serviços complementares restritos a `CAMERA`; `KMC-0101` separado de `KMS-0101`).
> - **Comodato Withdrawal & Central de Notificações:** `ComodatoWithdrawal`, `Notification`, `NotificationRecipient`, `NotificationPreference` (`emit_notification_in_tx` / `resolve_notifications_in_tx`).
> - **Performance de Estoque (`20261223120000_stock_performance_indexes`):** índices compostos e parciais `WHERE` em `equipment_inventories`, `equipment_requests`, `equipment_request_fulfillments`, `comodato_charge_inventories` e `contract_items`.
> - **Hardening RLS, FKs, Índices & LGPD (`20261224111000` → `20261224193000`):**
>   - `20261224111000_ddd_routes_rls` — políticas RLS para `ddd_routes`.
>   - `20261224140000_phase1_security_rls_and_functions` — hardening de funções SQL e RLS.
>   - `20261224143000_phase3_rls_least_privilege` e `20261224170000_phase3b_remaining_for_all_rls` — substituição de `FOR ALL` por policies least-privilege por comando.
>   - `20261224150000_phase4_schema_restrict_and_indexes` — 3 FKs `Cascade`→`Restrict` (`ContractItem.parentItem`, `ComodatoChargeInventory.comodatoCharge`, `ChargeItemContractItem.chargeItem`) + 25 índices de consulta/FK.
>   - `20261224160000_phase4b_partial_unique_indexes` — índices únicos parciais.
>   - `20261224180000_phase4b_drop_consumer_plaintext_pii` — drop definitivo de `consumer_accounts.document` e `consumer_accounts.responsible_cpf` após backfill criptografado.
>   - `20261224193000_outbox_xeqmate_signal_index` — índice parcial `outbox_events_xeqmate_created_at_idx` em `(target_system, created_at DESC) WHERE target_system = 'XEQMATE'`.

---

## 1. Legenda de Acesso (Caminhos RLS)

| Caminho | Contexto (`app.current_scope`) | Quem Acessa | Condição RLS |
|---------|-------------------------------|-------------|--------------|
| **1. Tenant** | `SUPORTE` \| `GESTOR` \| `INTEGRADOR` \| `CONSUMIDOR` | Dono da organização | `organization_id = current_organization_id` |
| **2. Carteira Gestor** | `GESTOR` | Gestor da carteira | `manager_id = current_actor_id` (ou `organizations.manager_id` ao vivo) |
| **3. Carteira Integrador** | `INTEGRADOR` | Integrador dono | `integrator_id = current_actor_id` |
| **4. Global SUPORTE** | `SUPORTE` | SUPORTE (operadora) | `true` (acesso total + custódia) |
| **5. Catálogo SUPORTE** | `SUPORTE` (escrita) / Parceiros (leitura `config:read`) | SUPORTE escreve; Gestor/Integrador leem catálogo | `scope = 'SUPORTE'` para escrita; `config:read` para SELECT em `products` |
| **6. SYSTEM** | `SYSTEM` (sem sessão, `executeSystemTransaction`) | Webhook Asaas, Jobs preguiçosos, caches globais não-PII | `*_system_all` policies |
| **7. Extrato Gestor Distribuição** | `GESTOR` (ator de distribuição) | Gestor vê suas parcelas e envia NF | `actor_org_id = current_organization_id` em `distribution_lines` e `distribution_invoices` |
| **8. Processador / Estoquista / Coordenador** | `PROCESSADOR` \| `ESTOQUISTA` \| `COORDENADOR` | Escopos dedicados sem herança de `SUPORTE`/`GESTOR` | Funções SQL `list_processor_*`, lote `app.current_equipment_batch_id` e leitura regional |

> **Nota:** `app.current_organization_id`, `app.current_actor_id`, `app.current_scope` injetados via `set_config(..., true)` (escopo de transação) em `executeTenantTransaction` / `executeSystemTransaction`.

---

## 2. Tabelas de Identidade & Autenticação

### 2.1 `organizations` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK, `@default(uuid())` |
| `name` | VarChar(160) | Único por `kind` |
| `kind` | Enum `OrganizationKind` | `OPERADORA` \| `PARCEIRA` \| `CONSUMIDORA` |
| `documentEncrypted` | Text? | AES-256-GCM (CNPJ) |
| `documentHash` | VarChar? | **UNIQUE** — SHA-256 + pepper para busca |
| `managerId` | UUID? | FK → `organizations.id` (auto-relacionamento) |
| `isDistributor` | Boolean | `@default(false)` — Gestor distribuidor |
| `paymentFlow` | Enum `PaymentFlow`? | `DIRETO` \| `VIA_INTEGRADOR` (legado, substituído por `ReceiptChannel`) |
| `usesAsaas` | Boolean | `@default(true)` (legado) |
| `deletedAt` | Timestamptz? | Soft delete |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 1. Tenant | SELECT/UPDATE/DELETE própria org |
| 2. Carteira Gestor | SELECT/INSERT/UPDATE integradores da carteira (`organizations_manager_portfolio_select`/`_insert`/`_update`, sem `DELETE`) |
| 3. Carteira Integrador | — |
| 4. Global SUPORTE | ALL (inclui `inCustody = true`) |
| 5. Catálogo | — |
| 6. SYSTEM | — |
| 7. Extrato Gestor | — |

**Permissões App:** `organization:read` (própria), `organization:update` (SUPORTE/Gestor próprio), `organization:archive` (SUPORTE)

---

### 2.2 `users` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (NOT NULL) |
| `email` | VarChar(254) | **UNIQUE** |
| `fullName` | VarChar(160) | — |
| `passwordHash` | Text | Argon2id (nunca em DTO) |
| `role` | Enum `UserRole` | `SUPORTE` \| `ESTOQUISTA` \| `PROCESSADOR` \| `GESTOR` \| `COORDENADOR` \| `INTEGRADOR` \| `FUNCIONARIO` |
| `documentEncrypted` | Text? | AES-256-GCM (CPF/documento, `20261230190000`) |
| `documentHash` | VarChar? | Índice único parcial `users_document_hash_key` (`WHERE deleted_at IS NULL`, `20261231000000`) |
| `status` | Enum `UserStatus` | `ACTIVE` \| `SUSPENDED` \| `DEPARTED` \| `IN_CUSTODY` |
| `mfaSecretEncrypted` | Text? | AES-256-GCM |
| `mfaEnabled` | Boolean | `@default(false)` |
| `lastLoginAt` | Timestamptz? | — |
| `onboardedAt` | Timestamptz? | — |
| `failedLoginCount` | Int | `@default(0)` — lockout 5×/15min |
| `lockedUntil` | Timestamptz? | — |
| `deletedAt` | Timestamptz? | Soft delete |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 1. Tenant | SELECT próprios dados (`users_self_read` — SELECT only) |
| 2. Carteira Gestor | SELECT usuários da carteira + `users_manager_portfolio_insert` (`GESTOR` org admin insere `INTEGRADOR` em org `PARCEIRA` da carteira) |
| 3. Carteira Integrador | SELECT próprios funcionários |
| 4. Global SUPORTE | ALL |
| 5. Catálogo | — |
| 6. SYSTEM | — |
| 7. Extrato Gestor | — |
| **AUTH** (escopo especial) | `users`: SELECT (credencial + papel); `sessions`: ALL; `login_attempts`: ALL |

**Permissões App:** `user:read` (próprio), `user:update` (próprio + SUPORTE/Gestor carteira), `user:archive` (SUPORTE/Gestor), `session:revoke` (próprio + SUPORTE)

---

### 2.3 `sessions` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `userId` | UUID | FK → `users.id` (CASCADE) |
| `tokenHash` | Text | **UNIQUE** — SHA-256 do token opaco |
| `ipAddress` | VarChar(45)? | — |
| `userAgent` | VarChar(512)? | — |
| `expiresAt` | Timestamptz | TTL 30 min (`SESSION_TTL_MS`), throttle de 5 min (`SESSION_REFRESH_THRESHOLD_MS`) e teto absoluto de 8h (`SESSION_ABSOLUTE_TTL_MS`) |
| `revokedAt` | Timestamptz? | Logout revoga no servidor |
| `createdAt` | Timestamptz | Base do teto absoluto de 8h |

**Acesso RLS:** Escopo `AUTH` (login/logout/validação) + `sessions_org_admin_team_read`/`_revoke` (`GESTOR` revoga `COORDENADOR`; `INTEGRADOR` revoga `FUNCIONARIO`) + `role_scope_update_guard` (`AS RESTRICTIVE FOR UPDATE`). `userId` usado para limpeza.

---

### 2.4 `login_attempts` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `userId` | UUID? | FK → `users.id` (SET NULL) |
| `email` | VarChar(254) | — |
| `succeeded` | Boolean | — |
| `ipAddress` | VarChar(45)? | — |
| `createdAt` | Timestamptz | — |

**Acesso RLS:** Escopo `AUTH` (registro tentativa). SUPORTE lê para segurança.

---

## 3. Tabelas de Conformidade & Auditoria (Append-Only)

### 3.1 `audit_logs` (PK: `id` UUID) — **REVOKE UPDATE, DELETE**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `actorId` | UUID? | FK → `users.id` (null = SYSTEM) |
| `action` | VarChar(80) | Ex: `CREATE_INTEGRATOR`, `UPDATE_PARTICIPATION` |
| `entityType` | VarChar(80) | Ex: `Organization`, `ProductParticipation` |
| `entityId` | UUID? | — |
| `organizationId` | UUID? | Denormalizado para RLS caminho 4/7 |
| `before` | Json? | Estado anterior |
| `after` | Json? | Estado posterior |
| `correlationId` | VarChar(64) | Rastreamento request |
| `createdAt` | Timestamptz | UTC |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | SELECT (paginado, filtros) |
| 6. SYSTEM / Escopos autenticados | `audit_logs_append` (`INSERT` para `SUPORTE`, `GESTOR`, `COORDENADOR`, `INTEGRADOR`, `CONSUMIDOR`, `PROCESSADOR`, `AUTH`, `SYSTEM`) |
| Demais | — |

**Permissão App:** `audit:read` (apenas SUPORTE)

---

### 3.2 `consent_records` (PK: `id` UUID) — **REVOKE UPDATE, DELETE**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `subjectEmail` | VarChar(254) | — |
| `purpose` | VarChar(80) | Finalidade (LGPD) |
| `documentVersion` | VarChar(20) | Versão do termo |
| `granted` | Boolean | — |
| `ipAddress` | VarChar(45)? | — |
| `createdAt` | Timestamptz | — |

**Acesso:** SUPORTE (gestão), Sistema (registro aceite)

---

### 3.3 `legal_documents` / `legal_document_versions` / `acceptances`
| Tabela | PK | Regras |
|--------|----|--------|
| `legal_documents` | `id` UUID | `type` UNIQUE (TERMOS_DE_USO, POLITICA_PRIVACIDADE, CONTRATO_GESTOR, etc.) |
| `legal_document_versions` | `id` UUID | `documentId` + `version` UNIQUE; `status`: `RASCUNHO` \| `PENDENTE_VALIDACAO_JURIDICA` \| `VIGENTE` \| `SUBSTITUIDA`; imutável após `VIGENTE` |
| `acceptances` | `id` UUID | `versionId` + `subjectEmail`; `userAgent`, `ipAddress`; append-only |

**Acesso:** `legal:document:manage` (SUPORTE), `legal:acceptance:read` (SUPORTE); `legal_documents_authenticated_read` e `legal_document_versions_authenticated_read` incluem `COORDENADOR`; `/termos` e `/privacidade` servem versão `VIGENTE` publicamente. Índices `legal_acceptances_version_id_idx` e `legal_acceptances_user_id_version_id_idx` (`20261231000000`).

---

### 3.4 `guardian_links` / `minor_authorizations`
| Tabela | PK | Regras |
|--------|----|--------|
| `guardian_links` | `id` UUID | Menor + Responsável + `relation` (PAI/MAE/TUTOR_LEGAL); `verifiedAt`, `active` |
| `minor_authorizations` | `id` UUID | Vincula menor → vínculo responsável → versão documento; append-only |

**Acesso:** `minor:read` / `minor:guardian:manage` (SUPORTE; Integrador restrito via RLS tenant)

---

## 4. Tabelas de Catálogo & Configuração (SUPORTE)

### 4.1 `products` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `code` | VarChar(40) | **UNIQUE** — Ex: `TOT01`, `MON01` |
| `name` | VarChar(160) | — |
| `description` | VarChar(500)? | Especificação técnica |
| `active` | Boolean | `@default(true)` |
| `isHardware` | Boolean | `@default(false)` — Totem = true |
| `hasComodato` | Boolean | `@default(false)` |
| `comodatoMonths` | Int? | Padrão 24 |
| `deletedAt` | Timestamptz? | Soft delete |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL (CRUD) |
| 5. Catálogo (parceiros) | SELECT (`config:read`) — Gestor/Integrador autenticados |
| 6. SYSTEM | SELECT (para `LicensePrice`, `ProductParticipation`) |

**Permissão App:** `config:product:manage` (SUPORTE), `config:read` (parceiros)

---

### 4.2 `responsible_companies` (SPE/Fornecedores) (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `name` | VarChar(160) | — |
| `documentEncrypted` | Text? | AES-256-GCM (CNPJ) |
| `documentHash` | VarChar? | **UNIQUE** — SHA-256 + pepper |
| `active` | Boolean | `@default(true)` |
| `deletedAt` | Timestamptz? | — |

**Acesso:** Apenas SUPORTE (caminho 4/5). `config:company:manage`

---

### 4.3 `product_company_links` (PK: `id` UUID) — Vigência por faixa
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `productId` | UUID | FK → `products.id` |
| `companyId` | UUID | FK → `responsible_companies.id` |
| `validFrom` | Timestamptz | Início vigência |
| `validTo` | Timestamptz? | Fim vigência (null = atual) |
| `repassAmount` | Decimal(12,2) | `@default(0)` — Valor repasse SPE |

**Acesso:** SUPORTE (caminho 4/5). `config:link:manage`

---

### 4.4 `product_participations` (PK: `id` UUID) — **Substitui ProductFinancialRule**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `productId` | UUID | FK → `products.id` |
| `actor` | Enum `ParticipationActor` | `SUPORTE` \| `SPE` \| `GESTOR` |
| `role` | VarChar(80) | Papel descritivo |
| `sharePercent` | Decimal(5,2) | % da distribuição |
| `shareAmount` | Decimal(12,2)? | Valor fixo (opcional) |
| `status` | Enum `ParticipationStatus` | `RASCUNHO` \| `APROVADA` — **Só APROVADA é usada** |
| `validFrom` | Timestamptz | — |
| `validTo` | Timestamptz? | — |

**Acesso:** SUPORTE (caminho 4/5). `config:participation:manage`
> **Regra:** Não exige soma 100%. Integrador **não** é ator.

---

### 4.5 `license_prices` (PK: `id` UUID) — **1:1 por produto/vigência**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `productId` | UUID | FK → `products.id` |
| `amount` | Decimal(12,2) | Preço da licença |
| `validFrom` | Timestamptz | — |
| `validTo` | Timestamptz? | — |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL |
| 5. Catálogo | SELECT SUPORTE + **Integrador** (precisa saber valor que paga ao SUPORTE) |
| 6. SYSTEM | SELECT (fechamento) |

**Permissão:** `config:license-price:manage` (SUPORTE), `config:read` (Integrador vê próprio)

---

### 4.6 `delinquency_policies` (PK: `id` UUID) — Versionada
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `version` | Int | **UNIQUE** |
| `blockAfterDays` | Int | `@default(5)` — Dias para bloqueio consumidor |
| `toleranceDays` | Int | `@default(0)` — Dias tolerância |
| `validFrom` | Timestamptz | — |
| `validTo` | Timestamptz? | — |

**Acesso:** SUPORTE (caminho 4/5). SYSTEM lê `blockAfterDays` (caminho 6). `config:policy:manage`

---

### 4.7 `ddd_routes` (PK: `id` UUID) — Roteamento Leads
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `ddd` | Char(2) | **UNIQUE** — "11", "21", "31" |
| `regionName` | VarChar(100) | — |
| `responsibleType` | Enum `DddResponsibleType` | `GESTOR` \| `DISTRIBUIDOR` \| `INTEGRADOR` |
| `responsibleOrgId` | UUID | FK → `organizations.id` |
| `active` | Boolean | `@default(true)` |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL |
| 2. Carteira Gestor | SELECT próprio (`responsibleOrgId = current_org`) |
| 3. Carteira Integrador | SELECT próprio (`responsibleOrgId = current_org`) |

**Permissão:** `config:ddd:manage` (SUPORTE)

---

### 4.8 `config_parameters` / `config_parameter_versions` (PK: `id` UUID)
Pendências do PDF (D-26) — `status`: `PENDENTE_VALIDACAO` \| `VALIDADO`; vigência por versão.

**Acesso:** SUPORTE (`config:parameter:manage`)

---

## 5. Tabelas de Parcerias & Canais

### 5.1 `receipt_channels` (PK: `id` UUID) — **Canal fixo por Integrador (D-08)**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador) — **UNIQUE** |
| `channel` | Enum `ReceiptChannel` | `OWN` \| `ASAAS` |
| `definedBy` | UUID | FK → `users.id` (quem cadastrou) |
| `createdAt` | Timestamptz | — |

**Acesso:** SUPORTE/Gestor (criam Integrador). `channel:manage` (SUPORTE). Imutável após cadastro (exceto decisão auditada Q-13).

---

### 5.2 `integrator_asaas_accounts` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador) — **UNIQUE** |
| `asaasAccountId` | VarChar(80) | Identificador conta Asaas |
| `apiKeyEncrypted` | Text | AES-256-GCM |
| `status` | Enum | `CONNECTED` \| `DISCONNECTED` \| `ERROR` |

**Acesso:** SUPORTE/Gestor (`integrator_asaas_accounts_gestor_portfolio_select`/`_insert`/`_update`, sem `DELETE`). `channel:manage`. Credenciais criptografadas. Para `integrator_asaas_customers`, `GESTOR` possui `integrator_asaas_customers_gestor_portfolio_select` e `_delete` (`20261231100000`).

---

### 5.3 `distributor_links` (PK: `id` UUID) — Gestor ↔ Distribuidor
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `managerId` | UUID | FK → `organizations.id` (Gestor) |
| `distributorId` | UUID | FK → `organizations.id` (Gestor com `isDistributor=true`) |
| `validFrom` | Timestamptz | — |
| `validTo` | Timestamptz? | — |
| `status` | Enum | `ACTIVE` \| `INACTIVE` |

**Acesso:** SUPORTE/Gestor (carteira). Substitui flag `isDistributor`.

---

## 6. Tabelas de Leads

### 6.1 `leads` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `origin` | VarChar(80) | `LANDING_EXTERNAL`, `INDICACAO`, `MANUAL` |
| `name` | VarChar(160) | — |
| `email` | VarChar(254) | — |
| `phone` | VarChar(20) | Normalizado E.164 |
| `ddd` | Char(2)? | Derivado do telefone |
| `message` | VarChar(1000)? | — |
| `status` | Enum `LeadStatus` | `NEW` \| `UNROUTED` \| `ASSIGNED` \| `CONVERTED` \| `DISCARDED` \| `DUPLICATE` |
| `assignedOrgId` | UUID? | FK → `organizations.id` |
| `assignedAt` | Timestamptz? | — |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL (vê tudo) |
| 2. Carteira Gestor | SELECT próprios (`assignedOrgId = current_actor_id`) |
| 3. Carteira Integrador | SELECT próprios (`assignedOrgId = current_actor_id`) |

**Permissão:** `lead:*` (SUPORTE: create/read/update/delete; Gestor/Integrador: read/update atribuídos)

---

### 6.2 `lead_events` (PK: `id` UUID) — Append-only
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `leadId` | UUID | FK → `leads.id` (CASCADE) |
| `action` | VarChar(80) | `INGESTED`, `ROUTED`, `REASSIGNED`, `DISCARDED` |
| `actorId` | UUID? | Null = SISTEMA |
| `details` | Json? | — |
| `createdAt` | Timestamptz | — |

**Acesso:** Mesma regra do `lead` pai.

---

## 7. Tabelas Comerciais (Integrador → Consumidor)

### 7.1 `consumer_accounts` (PK: `id` UUID) — **Tenant do consumidor final**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador dono) — **Denormalizado p/ RLS** |
| `name` | VarChar(160) | — |
| `kind` | Enum `ConsumerAccountKind` | `CONDOMINIO` \| `EMPRESA` \| `INDUSTRIA` \| `RESIDENCIA` |
| `dueDay` | Int | **1–31** (livre escolha do integrador, D-25) |
| `personType` | VarChar(4)? | `PF` \| `PJ` |
| `documentEncrypted` | Text? | AES-256-GCM (CPF/CNPJ; coluna plaintext `document` removida em `20261224180000`) |
| `documentHash` | VarChar? | SHA-256 + pepper para busca/dedupe |
| `cep` | VarChar(9)? | — |
| `addressNumber` | VarChar(20)? | — |
| `phone` | VarChar(20)? | — |
| `email` | VarChar(160)? | — |
| `responsibleName` | VarChar(160)? | — |
| `responsibleCpfEncrypted` | Text? | AES-256-GCM (CPF do responsável; coluna plaintext `responsible_cpf` removida em `20261224180000`) |
| `responsibleCpfHash` | VarChar? | SHA-256 + pepper para busca/auditoria |
| `responsibleEmail` | VarChar(160)? | — |
| `responsiblePhone` | VarChar(20)? | — |
| `responsibleRole` | VarChar(80)? | — |
| `deletedAt` | Timestamptz? | — |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 1. Tenant | Integrador vê próprias (`organizationId = current_organization_id`) |
| 2. Carteira Gestor | SELECT carteira (`manager_id` via `Organization.managerId`) |
| 4. Global SUPORTE | ALL |

**Permissão:** `contract:create/read/amend` (Integrador próprios, Gestor carteira, SUPORTE)

---

### 7.2 `contract_items` (PK: `id` UUID) — **Fato gerador da licença**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador dono) — **Denormalizado** |
| `consumerAccountId` | UUID | FK → `consumer_accounts.id` |
| `productId` | UUID | FK → `products.id` |
| `equipmentKitId` | UUID? | FK → `equipment_combos.id` |
| `parentItemId` | UUID? | FK → `contract_items.id` (serviço filho acoplado a hardware) |
| `replacedByItemId` | UUID? | **UNIQUE** — Substituição de item |
| `description` | VarChar(200) | **Identificação / Local do Ativo** (ex: "Portaria Principal") |
| `serialNumber` | VarChar(100)? | S/N do equipamento |
| `status` | Enum `AssetLicenseStatus` | `LIGADO` \| `DESLIGADO` — **Só LIGADO entra no faturamento** |
| `activationStatus` | Enum `ActivationStatus` | `AGUARDANDO_PAGAMENTO` \| `ATIVO` \| `BLOQUEADO` \| `DESATIVADO` |
| `paymentConfirmedAt` | Timestamptz? | — |
| `confirmedBy` | Enum `ActivationConfirmedBy`? | `GATEWAY` \| `SUPORTE_MANUAL` \| `INTEGRADOR_OWN` |
| `confirmationReason` | VarChar(500)? | — |
| `disabledReason` | VarChar(500)? | — |
| `enabledAt` | Timestamptz? | — |
| `disabledAt` | Timestamptz? | — |
| `latitude` | Decimal(10,8)? | Geolocalização instalação |
| `longitude` | Decimal(11,8)? | — |
| `accuracyMeters` | Float? | — |
| `installedAt` | Timestamptz? | — |
| `installedBy` | UUID? | FK → `users.id` |
| `addressSnapshot` | VarChar(300)? | Endereço no momento instalação |
| `deletedAt` | Timestamptz? | — |

**Acesso RLS:** Igual `consumer_accounts` (caminhos 1, 2, 4), protegido pelo trigger `BEFORE UPDATE` `guard_contract_items_gestor_update()` (`20261231100000`) que restringe `GESTOR` à desativação por retorno (`status='DESLIGADO'`, `activation_status='DESATIVADO'`).

**Regra Crítica:** `status = LIGADO` + `activationStatus = ATIVO` → entra no **Fechamento** (retrato do momento).

---

### 7.3 `equipment_combos` (PK: `id` UUID) — Agrupa hardware + serviços
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador) |
| `consumerAccountId` | UUID | FK → `consumer_accounts.id` |
| `name` | VarChar(160) | Ex: "Kit Portaria: Totem + Monitoramento" |
| `deletedAt` | Timestamptz? | — |

**Acesso:** Igual `consumer_accounts`.

---

## 8. Tabelas Financeiras (Cobrança, Fechamento, Taxa)

### 8.1 `charges` (PK: `id` UUID) — Cobrança ao consumidor final
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador dono) |
| `managerId` | UUID? | FK → `organizations.id` (Gestor denormalizado) |
| `consumerAccountId` | UUID | FK → `consumer_accounts.id` |
| `period` | Char(7) | `AAAA-MM` (referência) |
| `dueDate` | Timestamptz | Vencimento |
| `totalAmount` | Decimal(12,2) | Total (serviço + taxa se ASAAS) |
| `channel` | Enum `ChargeChannel` | `ASAAS` \| `OWN` |
| `status` | Enum `ChargeStatus` | `EMITIDA` \| `PAGA` \| `VENCIDA` \| `CANCELADA` \| `ESTORNADA` |
| `confirmedBy` | Enum `ActivationConfirmedBy`? | — |
| `asaasChargeId` | VarChar(80)? | **UNIQUE** — ID no Asaas |
| `paidAt` | Timestamptz? | — |
| `boletoSentAt` | Timestamptz? | Fluxo manual 1ª licença |
| `boletoReference` | VarChar(120)? | — |
| `integratorReportedPaidAt` | Timestamptz? | Fluxo manual |
| `deletedAt` | Timestamptz? | — |

**Acesso RLS:** Caminhos 1 (Integrador), 2 (Gestor), 4 (SUPORTE), 6 (SYSTEM - webhook).

**Regra:** Canal `ASAAS` → `totalAmount` inclui **R$ 2,00 taxa** (paga pelo consumidor). Canal `OWN` → taxa = 0.

---

### 8.2 `charge_items` (PK: `id` UUID) — Composição da cobrança
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `chargeId` | UUID | FK → `charges.id` |
| `organizationId` | UUID | Denormalizado |
| `type` | Enum `ChargeItemType` | `SERVICO` \| `FEE` |
| `contractItemId` | UUID? | FK → `contract_items.id` |
| `productId` | UUID? | FK → `products.id` |
| `description` | VarChar(200) | — |
| `amount` | Decimal(12,2) | — |
| `deletedAt` | Timestamptz? | — |

**Regra:** `type = FEE` → linha da taxa R$ 2,00 (apenas canal ASAAS, boleto pago).

---

### 8.3 `asaas_events` (PK: `id` UUID) — **Idempotência Webhook**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `eventId` | VarChar(80) | **UNIQUE** — Chave idempotência |
| `type` | VarChar(80) | `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, etc. |
| `payloadHash` | VarChar(128) | SHA-256 do payload |
| `receivedAt` | Timestamptz | — |
| `processedAt` | Timestamptz? | — |
| `outcome` | VarChar(40)? | `SUCCESS`, `DUPLICATE`, `ERROR` |

**Acesso:** Caminho 6 (SYSTEM) — INSERT + SELECT.

---

### 8.4 `operational_fee_entries` (PK: `id` UUID) — **Ledger Append-Only da Taxa**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador) |
| `chargeId` | UUID | FK → `charges.id` |
| `kind` | Enum `FeeEntryKind` | `APURADA` \| `ESTORNO` |
| `amount` | Decimal(12,2) | Sempre **2.00** ou **-2.00** |
| `reason` | VarChar(120) | Ex: `boleto_pago_asaas`, `cancelamento_antes_pagamento` |
| `createdAt` | Timestamptz | — |

**Regra:** **Nunca DELETE**. `UNIQUE (chargeId, kind)` — evita duplicidade. Taxa fora da base de distribuição (D-24).

---

### 8.5 `closing_reports` (PK: `id` UUID) — **Fechamento Mensal do Integrador p/ SUPORTE**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` (Integrador) |
| `managerId` | UUID? | FK → `organizations.id` (Gestor) |
| `period` | Char(7) | `AAAA-MM` |
| `dueDate` | Timestamptz? | Data limite pagamento (Q-06: provisório +10 dias) |
| `totalAmount` | Decimal(12,2) | `@default(0)` — Soma das linhas |
| `status` | Enum `ClosingReportStatus` | `GERADO` \| `AGUARDANDO_PAGAMENTO` \| `QUITADO` \| `VENCIDO` \| `CANCELADO` |
| `asaasChargeId` | VarChar(80)? | **UNIQUE** — Boleto SUPORTE |
| `generatedAt` | Timestamptz | — |
| `paidAt` | Timestamptz? | — |

**Único:** `(organizationId, period)` — **Um por integrador/período**. Imutável após geração.

**Linhas (`closing_report_lines`):**
- `type = LICENSE`: 1:1 por `ContractItem` ativo (`LIGADO` + `ATIVO`) × `LicensePrice` vigente
- `type = FEE`: 1 por `Charge` paga via ASAAS desde fechamento anterior

---

### 8.6 `closing_report_lines` (PK: `id` UUID)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `reportId` | UUID | FK → `closing_reports.id` |
| `organizationId` | UUID | Denormalizado |
| `type` | Enum `ClosingLineType` | `LICENSE` \| `FEE` |
| `contractItemId` | UUID? | Ref. licença |
| `productId` | UUID? | Ref. produto |
| `consumerAccountId` | UUID? | Ref. consumidora |
| `chargeId` | UUID? | Ref. charge (linha FEE) |
| `description` | VarChar(200) | — |
| `quantity` | Int | `@default(1)` |
| `unitPrice` | Decimal(12,2) | — |
| `amount` | Decimal(12,2) | — |

---

### 8.7 `access_blocks` (PK: `id` UUID) — **Bloqueio/Liberação Lazy + Idempotente**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `organizationId` | UUID | FK → `organizations.id` |
| `scope` | Enum `AccessBlockScope` | `CONTA` (consumidor) \| `INTEGRADOR` (fechamento) |
| `consumerAccountId` | UUID? | Se scope = CONTA |
| `reason` | VarChar(120) | Ex: `charge_overdue_5d`, `closing_report_unpaid` |
| `startedAt` | Timestamptz | `@default(now())` |
| `endedAt` | Timestamptz? | Quitação encerra imediatamente |
| `createdAt` | Timestamptz | — |

**Acesso:** Caminho 6 (SYSTEM) — avaliação preguiçosa diária.

---

## 9. Tabelas de Distribuição (Apuração)

### 9.1 `distribution_runs` (PK: `id` UUID) — **Por Produto + Período**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `period` | Char(7) | `AAAA-MM` |
| `productId` | UUID | FK → `products.id` |
| `productName` | VarChar(160) | Snapshot |
| `productCode` | VarChar(40) | Snapshot |
| `baseAmount` | Decimal(12,2) | **Base = licenças quitadas no fechamento** (taxa excluída) |
| `licenseCount` | Int | `@default(0)` |
| `reportCount` | Int | `@default(0)` |
| `feeExcludedAmount` | Decimal(12,2) | `@default(0)` — Taxa R$ 2,00 fora da base |
| `status` | Enum `DistributionRunStatus` | `PREVISTO` \| `PAGO` \| `CONCILIADO` |
| `generatedAt` | Timestamptz | — |
| `paidAt` | Timestamptz? | Marcação manual SUPORTE |
| `reconciledAt` | Timestamptz? | — |

**Único:** `(period, productId)`

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL |
| 7. Extrato Gestor | SELECT runs que contêm linhas próprias (`EXISTS distribution_lines WHERE actor_org_id = current_org`) |

---

### 9.2 `distribution_lines` (PK: `id` UUID) — **Por Ator (SUPORTE, SPE, Gestor)**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `runId` | UUID | FK → `distribution_runs.id` |
| `actor` | Enum `ParticipationActor` | `SUPORTE` \| `SPE` \| `GESTOR` |
| `role` | VarChar(80) | Papel descritivo |
| `actorOrgId` | UUID? | **GESTOR**: organização do gestor |
| `actorCompanyId` | UUID? | **SPE**: `responsible_companies.id` |
| `sharePercent` | Decimal(5,2) | % da participação |
| `baseAmount` | Decimal(12,2) | Base da linha |
| `amount` | Decimal(12,2) | Valor calculado |
| `status` | Enum `DistributionLineStatus` | `PREVISTO` \| `PAGO` \| `CONCILIADO` |
| `description` | VarChar(200) | — |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 4. Global SUPORTE | ALL |
| 7. Extrato Gestor | SELECT próprias (`actor_org_id = current_organization_id`) + `distribution_invoices` (índice único parcial `distribution_invoices_period_actor_org_id_invoice_number_uidx`) |

> **Regra:** Integrador **não** é ator de distribuição (D-22, D-23). Taxa R$ 2,00 100% SUPORTE (D-24). Para saúde financeira do Gestor, `list_gestor_charge_health(UUID[])` (`20261231110000`) retorna parcelas `split`, `boleto_sent_at` e `integrator_reported_paid_at` sem expor valores monetários B2C. Comodato (`comodato_charges`, `comodato_installments`, `comodato_charge_inventories`, `comodato_withdrawals`) checa `organizations.manager_id` ao vivo (`20261231100000`).

---

## 10. Tabelas de Hardware & Logística

### 10.1 `equipment_inventories` (PK: `id` UUID) — **Custódia Física por S/N**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `serialNumber` | VarChar(100) | **UNIQUE** — Número de série imutável |
| `productId` | UUID | FK → `products.id` (`isHardware = true`) |
| `batchId` | UUID? | FK → `equipment_batches.id` |
| `assignedOrgId` | UUID? | FK → `organizations.id` (Gestor/Integrador atual) |
| `distributorOrgId` | UUID? | FK → `organizations.id` (Distribuidor se aplicável) |
| `currentConsumerAccountId` | UUID? | FK → `consumer_accounts.id` (se `INSTALADO`) |
| `status` | Enum `EquipmentStatus` | `EM_ESTOQUE` → `EM_TRANSITO_GESTOR` → `ESTOQUE_GESTOR` → `EM_TRANSITO_INTEGRADOR` → `CONSIGNADO_INTEGRADOR` → `INSTALADO` → `RMA_DEFEITO` → `BAIXADO` |
| `activationStatus` | Enum `ActivationStatus`? | Sincronizado com `ContractItem` |
| `comodatoMonthsTotal` | Int | `@default(24)` |
| `comodatoMonthsElapsed` | Int | `@default(0)` — Conta só quando `INSTALADO` |
| `replacedBySerial` | VarChar(100)? | S/N substituto |
| `replacesSerial` | VarChar(100)? | S/N substituído |
| `parentInventoryId` | UUID? | FK → `equipment_inventories.id` (bundle) |

**Acesso RLS:**
| Caminho | Permissão |
|---------|-----------|
| 1. Tenant | Integrador vê `CONSIGNADO_INTEGRADOR` + `INSTALADO` próprios |
| 2. Carteira Gestor | `equipment_inventories_gestor_distributor_select`/`_update` + `SELECT` de carteira em `equipment_requests`, `equipment_request_fulfillments`, `equipment_movements`, `equipment_dispatch_documents` e `equipment_batches` (`20261231100000`, inclusive envios diretos `SUPORTE_CENTRAL`) |
| 4. Global SUPORTE / 8. Estoquista | SUPORTE ALL; `ESTOQUISTA` restrito ao lote `app.current_equipment_batch_id` (`20261230110000`/`120000`) |
| 6. SYSTEM | — |

---

### 10.2 `equipment_batches` (PK: `id` UUID) — Lote Entrada (NF/Fornecedor)
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `code` | VarChar(100) | **UNIQUE** — Código lote/NF |
| `supplierId` | UUID | FK → `responsible_companies.id` |
| `productId` | UUID? | FK → `products.id` |
| `receivedAt` | Timestamptz | — |
| `status` | Enum `EquipmentBatchStatus` | `ABERTO` \| `EM_RECEBIMENTO` \| `CONCLUIDO` \| `CANCELADO` |
| `expectedQuantity` | Int | `@default(1)` |

**Acesso:** SUPORTE (caminho 4) + Gestor Distribuidor (caminho 2).

---

### 10.3 `equipment_requests` (PK: `id` UUID) — Solicitação Remessa
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `requesterOrgId` | UUID | FK → `organizations.id` (Integrador/Gestor) |
| `destination` | Enum `EquipmentRequestDestination` | `GESTOR_DISTRIBUIDOR` \| `SUPORTE_CENTRAL` |
| `targetOrgId` | UUID? | FK → `organizations.id` (destino) |
| `productId` | UUID | FK → `products.id` |
| `quantity` | Int | — |
| `consumerAccountId` | UUID? | Se para consumidora específica |
| `isKit` | Boolean | `@default(false)` |
| `kitCamerasCount` | Int? | — |
| `kitCameraProductId` | UUID? | FK → `products.id` |
| `status` | Enum `EquipmentRequestStatus` | `PENDENTE` \| `ATENDIDO` \| `RECUSADO` \| `CANCELADO` |
| `responseNotes` | Text? | S/Ns despachados ou motivo recusa |

**Acesso:** Requester (caminho 1/2), Target (caminho 2/4).

---

## 11. Tabelas de Integração (Outbox)

### 11.1 `outbox_events` (PK: `id` UUID) — **Fila Integrações Externas**
| Campo | Tipo | Regra |
|-------|------|-------|
| `id` | UUID | PK |
| `eventType` | VarChar(80) | `PRODUCT_UPSERTED`, `COMPANY_UPSERTED`, `PARTICIPATION_APPROVED`, `DDD_ROUTE_CHANGED`, `PARTNER_CREATED`, `POLICY_CHANGED` |
| `targetSystem` | VarChar(40) | `OMNI` \| `MARTES` \| `MKT` \| `LUX` \| `XEQMATE` \| `USER_ERROR_REPORT` |
| `payload` | Json | **NUNCA dados restritos/criptografados** |
| `status` | Enum `OutboxStatus` | `PENDING` \| `PROCESSING` \| `COMPLETED` \| `FAILED` |
| `attempts` | Int | `@default(0)` |
| `lastError` | VarChar(500)? | — |
| `createdAt` | Timestamptz | — |
| `dispatchedAt` | Timestamptz? | — |

**Acesso:** SUPORTE (`integration:outbox:read`), `PROCESSADOR` (`INSERT` restrito a `XEQMATE` + funções `list_processor_signal_accounts` e `list_processor_account_items_overview`). Dispatcher roda como SYSTEM. Índices parciais `outbox_events_xeqmate_created_at_idx`, `outbox_events_xeqmate_account_created_idx` (JSONB `consumerAccountId`) e `outbox_events_created_at_idx` (`20261231000000`).

**Regra:** Gravado **na mesma transação** da mudança de negócio. HMAC + retry exponencial + dead-letter.

---

## 12. Resumo: Matriz de Leitura por Papel

| Tabela | SUPORTE | Estoquista | Processador | Gestor | Integrador | Coordenador | Funcionário | SYSTEM |
|--------|:-------:|:----------:|:-----------:|:------:|:----------:|:-----------:|:-----------:|:------:|
| `organizations` | ✅ ALL | ✅ Própria | — | ✅ Carteira (sem DELETE) | ✅ Própria | ✅ Carteira (READ) | — | — |
| `users` | ✅ ALL | ✅ Próprio | ✅ Próprio | ✅ Carteira (+INSERT `INTEGRADOR`) | ✅ Próprios/Funcionários | ✅ Próprio | ✅ Próprio | — |
| `sessions` | — | — | — | ✅ Revoga `COORDENADOR` | ✅ Revoga `FUNCIONARIO` | — | — | AUTH |
| `login_attempts` | ✅ Segurança | — | — | — | — | — | — | AUTH |
| `audit_logs` | ✅ READ/INSERT | — | ✅ INSERT | ✅ INSERT | ✅ INSERT | ✅ READ/INSERT | — | INSERT |
| `consent_records` | ✅ | — | — | — | — | — | — | — |
| `legal_documents` | ✅ MANAGE | — | — | ✅ READ | ✅ READ | ✅ READ | ✅ READ | — |
| `products` | ✅ CRUD | ✅ READ min | — | ✅ READ (`config:read`) | ✅ READ (`config:read`) | ✅ READ | ✅ READ | SELECT |
| `responsible_companies` | ✅ CRUD | — | — | — | — | — | — | — |
| `product_company_links` | ✅ CRUD | — | — | — | — | — | — | — |
| `product_participations` | ✅ CRUD | — | — | — | — | — | — | SELECT |
| `license_prices` | ✅ CRUD | — | — | — | ✅ READ (próprias) | — | — | SELECT |
| `delinquency_policies` | ✅ CRUD | — | — | — | — | — | — | SELECT (blockAfterDays) |
| `ddd_routes` | ✅ CRUD | — | — | ✅ READ (próprias) | ✅ READ (próprias) | ✅ READ | — | — |
| `receipt_channels` | ✅ READ | — | — | ✅ READ (carteira) | ✅ READ (própria) | — | — | — |
| `integrator_asaas_accounts` | ✅ CRUD | — | — | ✅ C/R/U (carteira) | ✅ ALL (própria) | — | — | — |
| `integrator_asaas_customers` | ✅ ALL | — | — | ✅ R/D (carteira) | ✅ ALL (própria) | — | — | ✅ ALL |
| `leads` | ✅ ALL | — | — | ✅ Atribuídos | ✅ Atribuídos | ✅ Carteira (READ) | — | — |
| `consumer_accounts` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | ✅ Delegado | ✅ Delegado | — |
| `contract_items` | ✅ ALL | — | — | ✅ Carteira (+trigger) | ✅ Próprias | ✅ Delegado | ✅ Delegado | — |
| `equipment_combos` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | — | — | — |
| `charges` | ✅ ALL | — | — | ✅ Carteira (sem `INTEGRADOR_ASAAS`) | ✅ Próprias | — | — | ✅ Webhook |
| `charge_items` | ✅ ALL | — | — | ✅ Carteira (sem `INTEGRADOR_ASAAS`) | ✅ Próprias | — | — | — |
| `asaas_events` | — | — | — | — | — | — | — | ✅ INSERT/SELECT |
| `operational_fee_entries` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | — | — | — |
| `closing_reports` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | — | — | ✅ INSERT (geração) |
| `closing_report_lines` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | — | — | — |
| `access_blocks` | ✅ ALL | — | — | ✅ Carteira | ✅ Próprias | — | — | ✅ INSERT/UPDATE (lazy eval) |
| `distribution_runs` | ✅ ALL | — | — | ✅ Extrato (caminho 7) | — | — | — | — |
| `distribution_lines` | ✅ ALL | — | — | ✅ Extrato (caminho 7) | — | — | — | — |
| `distribution_invoices` | ✅ ALL | — | — | ✅ Extrato (caminho 7) | — | — | — | — |
| `equipment_inventories` | ✅ ALL | ✅ Lote/Scanner | — | ✅ Carteira/Distrib. (sem DELETE) | ✅ Consignado/Instalado | — | — | — |
| `equipment_batches` | ✅ ALL | ✅ Lote atual | — | ✅ Carteira/Distribuidor | — | — | — | — |
| `equipment_requests` | ✅ ALL | ✅ Lote atual | — | ✅ Carteira/Target/Requester | ✅ Requester | — | — | — |
| `outbox_events` | ✅ READ | — | ✅ INSERT `XEQMATE` + funções SQL | — | — | — | — | Dispatcher |
| `notifications` / `notification_recipients` | ✅ ALL | — | ✅ Emissão (`emit_notification_in_tx`) | ✅ Próprias/Carteira | ✅ Próprias | ✅ Próprias | ✅ Próprias | — |
| `rate_limit_buckets` | — | — | — | — | — | — | — | Global operacional (sem RLS; chave HMAC pseudonimizada; função `consume_rate_limit_bucket`) |

---

## 13. Convenções Obrigatórias (Todas as Tabelas Novas)

| Convenção | Implementação |
|-----------|---------------|
| **PK** | `id UUID @default(uuid()) @db.Uuid` |
| **Tenant** | `organizationId UUID` (ou `managerId`/`integratorId`/`actorOrgId` conforme caso) |
| **RLS** | `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` + policies nos caminhos RLS documentados (§1 e `ste-dev.md` §3.2) |
| **Soft Delete** | `deletedAt DateTime? @map("deleted_at") @db.Timestamptz(3)` + índice |
| **Dinheiro** | `Decimal @db.Decimal(12, 2)` — **Nunca float** |
| **Datas** | `DateTime @db.Timestamptz(3)` — UTC no banco |
| **Auditoria** | `createdBy`, `updatedBy` (UUID?), `createdAt`, `updatedAt` |
| **Append-Only** | `REVOKE UPDATE, DELETE ON tabela FROM PUBLIC` (migração) |
| **Classificação Dado** | Cada campo sensível no `glossario.md` §5 com finalidade/retenção/controles |

---

**Fim do Esquema do Banco v1.4**  
**Próxima revisão:** Ao adicionar novas tabelas nas Fases F3–F7 — validar RLS e matriz de acesso com Tech Lead.
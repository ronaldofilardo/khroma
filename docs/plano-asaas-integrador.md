# Spec v2 — Cobrança de Clientes Finais via Conta Asaas Própria do Integrador

**Status:** Draft Finalizado (Fase 1B — pós-3º Goldfish-Review) — Aguardando confirmação final (`PASS`)  
**Data:** 2026-12-20  
**Metodologia:** Elephant-Goldfish Model (EGM) + STE-DEV `3.4.1`  
**Escopo deste documento:** Especificação técnica e de negócio completa antes de qualquer edição de código em `src/` ou `prisma/`.  
**Referências base:** [ste-dev.md](file:///c:/apps/khroma/docs/ste-dev.md), [schema.prisma](file:///c:/apps/khroma/prisma/schema.prisma), [eslint.config.mjs](file:///c:/apps/khroma/eslint.config.mjs)

---

## 1. Visão Geral, Separação de Relações e Invariantes Inegociáveis

Permitir que o **Integrador** conecte sua **própria conta Asaas** ao KHROMA para emitir links de pagamento das parcelas mensais de comodato (equipamentos + serviços) aos seus clientes finais, de modo que **100% do valor pago caia direto na conta Asaas do Integrador**.

O sistema atende integradores com **baixo letramento digital**: a configuração é guiada em poucos cliques, com suporte de **onboarding assistido** pelo Gestor (da própria carteira) ou pelo SUPORTE, sem jobs automáticos e sem criação de variáveis dinâmicas na Vercel por integrador.

### Invariantes Inegociáveis

1. **Conta própria e identidade do recebedor (100% Integrador)**
   - A cobrança é criada diretamente na conta Asaas do Integrador com a `apiKey` dele.
   - No Asaas (página de pagamento, QR Code Pix, boleto, cartão e comprovante bancário), o **recebedor/beneficiário exibido ao cliente final é exclusivamente o Integrador** (razão social/nome fantasia e CPF/CNPJ da conta dele). A **Khroma nunca aparece como recebedora**.
   - Tanto o campo `description` enviado ao Asaas quanto a mensagem pronta para WhatsApp usam **sempre o nome do Integrador** (nunca `"Khroma"`). Exemplo: `"<Nome do Integrador> — Contrato <Cliente> — Parcela 4/24 (comp. 01/2027)"`.

2. **Separação estrita das duas relações comerciais**
   - **`SUPORTE ↔ Integrador`:** licenças mensais + taxa operacional de R$ 2,00 no fechamento mensal, **totalmente independentes** de o cliente final pagar o Integrador. Atraso ou inadimplência do cliente final **nunca** é motivo de contestação de licença.
   - **`Integrador ↔ Cliente Final`:** parcela do comodato cobrada via Asaas do Integrador. O CRM apenas emite o link e acompanha o status para ajudar o Integrador. Se o Integrador optar por pagar a parcela do próprio bolso ou receber por fora, o CRM não tem gerência sobre o dinheiro.

3. **Taxa operacional de R$ 2,00 (`OperationalFeeEntry` + `ClosingReport`)**
   - **Regra de contagem:** **1 parcela paga via Asaas = 1 cobrança paga = R$ 2,00** no fechamento mensal do Integrador. Nunca agrupar duas parcelas em uma única cobrança. Se um cliente pagar 2 parcelas no mês (ex.: uma atrasada e a corrente), são **2 taxas (R$ 4,00)**.
   - **Fora da fatura do cliente:** `getOperationalFee('INTEGRADOR_ASAAS') === 0`. O cliente final paga o valor exato do contrato; os R$ 2,00 são cobrados exclusivamente do Integrador no fechamento mensal.
   - **Baixa manual / pagamento por fora:** taxa **R$ 0,00**.
   - **Cobrança de homologação (`isSandbox: true`):** taxa **R$ 0,00** (nunca entra no fechamento nem no ledger de taxas).
   - **Sem estorno e não contestável:** estorno ou chargeback do cliente final apenas marca a parcela como `ESTORNADA` e avisa o Integrador; **não** lança crédito `ESTORNO` em `OperationalFeeEntry` e **não** revoga serviços ou equipamentos. Linhas `FEE` permanecem não contestáveis; deferir contestação de licença não remove taxa Asaas associada.
   - **Apuração sem janela de data:** o fechamento cobra toda `Charge` com `channel: 'INTEGRADOR_ASAAS'`, `isSandbox: false`, `status: 'PAGA'`, `settlementSource IN ('ASAAS_WEBHOOK', 'ASAAS_SYNC')`, `deletedAt: null` cujo `id` ainda **não** conste em `ClosingReportLine` de relatório não `SUBSTITUIDO`/`CANCELADO`. Elimina perda de taxa por revisão tardia.
   - **Ledger `OperationalFeeEntry`:** na quitação via Asaas de cobrança não sandbox (`isSandbox: false`), cria registro append-only `OperationalFeeEntry(kind: 'APURADA', amount: 2.00)` (idempotente pela unique `[chargeId, kind]`). **Nunca** cria `ESTORNO` para `INTEGRADOR_ASAAS`.

4. **Zero bloqueio por atraso do cliente final**
   - Cobrança `INTEGRADOR_ASAAS` vencida apenas transita para `VENCIDA` (com destaque visual no painel do Integrador).
   - **Nunca** abre `AccessBlock(scope: 'CONTA')`, **nunca** bloqueia `ContractItem` e **nunca** emite sinal Xeqmate (`CONSUMER_DEFAULT`).
   - Também **não** impede o desbloqueio de `AccessBlock(CONTA)` disparado por pendência do canal `ASAAS`/`OWN`.

5. **Escopo temporal da geração**
   - O Integrador pode gerar o link da **parcela do mês corrente** e também de **parcelas atrasadas de meses anteriores** não geradas.
   - **Não** é permitida a geração adiantada de parcelas de meses futuros.

6. **Visibilidade, privacidade e salvaguarda jurídica**
   - Painel de parcelas com valores cobrados do cliente final (`/painel/financeiro`): visível apenas para o **Integrador**. O papel **`FUNCIONARIO`** pode apenas visualizar/copiar links já gerados (apoio operacional), sem configurar chave Asaas, gerar/regenerar cobrança ou dar baixa manual.
   - **Gestor não vê `Charge.totalAmount`** de `INTEGRADOR_ASAAS`: bloqueio garantido em duas camadas (policy RLS no banco **e** filtro em query).
   - **Fechamento mensal (Integrador, Gestor e SUPORTE):** exibe resumo `"Taxas operacionais Asaas: N parcelas pagas × R$ 2,00 = R$ X,XX"` e detalhe linha a linha com **cliente, contrato, parcela `x/y`, competência e data do pagamento Asaas**, **sem exibir `Charge.totalAmount`**. Detalhe exibido na UI e impressão; o CSV consolidado existente (`src/modules/billing/domain/closing-csv-rules.ts`) **não** precisa ser alterado para detalhe linha a linha.
   - **Salvaguarda de auditoria:** `Charge.totalAmount` e os snapshots em `AuditLog` (com nomes de ação dedicados `*_INTEGRADOR_ASAAS_*` para não misturar com o legado) permanecem persistidos no banco para auditoria ou disputa judicial. O `GESTOR` é impedido de lê-los tanto nas tabelas `charges`/`charge_items` quanto em `audit_logs`.

7. **Onboarding assistido e ambiente `SANDBOX`**
   - **Integrador**, **Gestor** (exclusivamente para integradores da própria carteira) e **SUPORTE** podem configurar/validar a chave Asaas, desconectar/revogar e disparar o teste Pix de R$ 5,00. Toda ação é registrada em `AuditLog`.
   - A `apiKey` **nunca** é retornada em claro após salva — apenas os últimos 4 dígitos (`apiKeyLast4`).
   - A troca de ambiente para `SANDBOX` é restrita **exclusivamente ao papel `SUPORTE`**, com banner inequívoco de modo teste. A cobrança carrega `isSandbox: true` como snapshot imutável na criação (mesmo que a conta seja promovida depois para `PRODUCTION`).

8. **Sem jobs automáticos**
   - Emissão de cobrança: sob demanda via botão (`Gerar link Asaas` → `Copiar mensagem` + `Enviar no WhatsApp`).
   - Conciliação: webhook é o fluxo principal; botão `Atualizar status` (por linha e em lote) e sincronização automática pré-fechamento servem de reserva/garantia.

---

## 2. Modelo de Dados (`prisma/schema.prisma`), Índices e Políticas RLS

Todas as alterações de schema são **aditivas** (sem remoção ou quebra de colunas/enums existentes), compatíveis com o rollback aditivo documentado em [ste-dev.md §3.6](file:///c:/apps/khroma/docs/ste-dev.md).

### 2.1 Enums

```prisma
enum ChargeChannel {
  ASAAS            // canal delegado ao Asaas da plataforma (+R$ 2,00 na fatura do cliente)
  OWN              // canal próprio: integrador cobra por fora, taxa zero
  INTEGRADOR_ASAAS // conta Asaas própria do integrador (taxa R$ 2,00 no fechamento mensal)

  @@map("charge_channel")
}

enum ChargeSettlementSource {
  ASAAS_WEBHOOK
  ASAAS_SYNC
  MANUAL

  @@map("charge_settlement_source")
}

enum IntegratorAsaasEnvironment {
  PRODUCTION
  SANDBOX

  @@map("integrator_asaas_environment")
}

enum IntegratorAsaasStatus {
  CONNECTED
  INVALID_KEY
  ACCOUNT_PENDING
  WEBHOOK_ERROR
  DISCONNECTED

  @@map("integrator_asaas_status")
}
```

### 2.2 Novas Tabelas

#### `IntegratorAsaasAccount` (`@@map("integrator_asaas_accounts")`)
Armazena credenciais criptografadas e estado operacional da conta Asaas de cada Integrador (uma por organização).

| Campo | Tipo Prisma | Mapa / Restrição | Observação |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid()) @db.Uuid` | UUID v4 (R-39) |
| `organizationId` | `String` | `@unique @map("organization_id") @db.Uuid` | FK `Organization` (`onDelete: Restrict`) |
| `environment` | `IntegratorAsaasEnvironment` | `@default(PRODUCTION)` | Alteração para `SANDBOX` só `SUPORTE` |
| `apiKeyEncrypted` | `String?` | `@map("api_key_encrypted")` | AES-256-GCM via `encryptField` (`FIELD_ENCRYPTION_KEY`); limpo ao desconectar |
| `apiKeyLast4` | `String?` | `@map("api_key_last4") @db.VarChar(4)` | Exibição mascarada na UI |
| `webhookSlug` | `String` | `@unique @map("webhook_slug") @db.VarChar(64)` | 32 bytes hex opaco (`randomBytes(32).toString('hex')`) |
| `webhookId` | `String?` | `@map("webhook_id") @db.VarChar(80)` | ID devolvido pelo `POST /v3/webhooks` |
| `webhookTokenEncrypted` | `String?` | `@map("webhook_token_encrypted")` | AES-256-GCM do `authToken` de 48 chars (`randomBytes(24).toString('hex')`) |
| `status` | `IntegratorAsaasStatus` | `@default(DISCONNECTED)` | Estado exibido na UI e no alerta de saúde |
| `lastValidatedAt` | `DateTime?` | `@map("last_validated_at") @db.Timestamptz(3)` | Última validação de chave |
| `lastTestChargeId` | `String?` | `@map("last_test_charge_id") @db.VarChar(80)` | ID do último Pix teste de R$ 5,00 |
| `lastTestConfirmedAt` | `DateTime?` | `@map("last_test_confirmed_at") @db.Timestamptz(3)` | Carimbo confirmado via webhook + fetch-back |
| `lastSyncAt` | `DateTime?` | `@map("last_sync_at") @db.Timestamptz(3)` | Última revisão em lote bem-sucedida |
| `lastError` | `String?` | `@map("last_error") @db.VarChar(300)` | Mensagem sanitizada (nunca contém `apiKey`) |
| `createdAt`, `updatedAt`, `deletedAt` | `DateTime` / `DateTime?` | `@db.Timestamptz(3)` | Soft delete (R-33) |
| `createdBy`, `updatedBy` | `String?` | `@db.Uuid` | Auditoria |

Índices: `@@index([status])`, `@@index([deletedAt])`.

#### `IntegratorAsaasCustomer` (`@@map("integrator_asaas_customers")`)
Vínculo do consumidor final (`ConsumerAccount`) com o ID de cliente dentro da conta Asaas específica (`asaasAccountId`). Trocar conta/ambiente não reaproveita IDs inválidos.

| Campo | Tipo Prisma | Mapa / Restrição |
|---|---|---|
| `id` | `String` | `@id @default(uuid()) @db.Uuid` |
| `organizationId` | `String` | `@map("organization_id") @db.Uuid` |
| `asaasAccountId` | `String` | `@map("asaas_account_id") @db.Uuid` (FK `IntegratorAsaasAccount`) |
| `consumerAccountId` | `String` | `@map("consumer_account_id") @db.Uuid` (FK `ConsumerAccount`) |
| `asaasCustomerId` | `String` | `@map("asaas_customer_id") @db.VarChar(80)` |
| `createdAt`, `updatedAt` | `DateTime` | `@db.Timestamptz(3)` |

Constraints e índices: `@@unique([asaasAccountId, consumerAccountId])`, `@@index([organizationId])`.

### 2.3 Campos Aditivos em Tabelas Existentes

- **`model Charge`**:
  - `installmentNumber Int? @map("installment_number")` — snapshot imutável `x` da parcela.
  - `totalInstallments Int? @map("total_installments")` — snapshot imutável `y` (`contractTermMonths`).
  - `installmentLabel String? @map("installment_label") @db.VarChar(200)` — rótulo imutável gravado na criação (com nome do Integrador, cliente/contrato, parcela `x/y` e competência).
  - `asaasInvoiceUrl String? @map("asaas_invoice_url") @db.VarChar(500)` — URL da fatura Asaas (`invoiceUrl`) para cópia/WhatsApp.
  - `settlementSource ChargeSettlementSource? @map("settlement_source")` — `ASAAS_WEBHOOK` | `ASAAS_SYNC` | `MANUAL`.
  - `manualPaymentMethod String? @map("manual_payment_method") @db.VarChar(40)` — `DINHEIRO` | `PIX_DIRETO` | `TRANSFERENCIA` | `OUTRO`.
  - `lastSyncedAt DateTime? @map("last_synced_at") @db.Timestamptz(3)` — carimbo da última checagem individual ou em lote.
  - `isSandbox Boolean @default(false) @map("is_sandbox")` — snapshot imutável do ambiente na emissão (impede que cobrança `SANDBOX` vire taxa após troca para `PRODUCTION`).
  - **Novo índice:** `@@index([organizationId, channel, status])` (otimiza revisão em lote e apuração do fechamento).
  - **Invariante obrigatória:** em cobranças `INTEGRADOR_ASAAS`, o campo `confirmedBy` **permanece sempre `null`** (inclusive na baixa manual, que usa exclusivamente `settlementSource: 'MANUAL'`). Evita contaminação de queries legadas de 1ª licença.

- **`model ClosingReportLine`**:
  - `feeChargePaidAt DateTime? @map("fee_charge_paid_at") @db.Timestamptz(3)` — data do pagamento via Asaas para exibição/impressão sem join em `Charge.totalAmount`.
  - `installmentLabel String? @map("installment_label") @db.VarChar(200)` — identificação fixa da parcela que gerou a taxa (cliente, contrato, `x/y`, competência).

- **`model AsaasEvent`**:
  - `organizationId String? @map("organization_id") @db.Uuid` — rastreabilidade por Integrador (nulo para eventos do webhook global da plataforma).
  - `environment String? @map("environment") @db.VarChar(20)` — `PRODUCTION` | `SANDBOX` quando aplicável.

### 2.4 Políticas RLS (`ENABLE` + `FORCE ROW LEVEL SECURITY`)

#### Novas tabelas
> **Atenção ao `scopeFromRole` (`src/server/session.ts:30-35`):** `FUNCIONARIO` herda `app.current_scope = 'INTEGRADOR'`, `COORDENADOR` herda `'GESTOR'` e `ESTOQUISTA` herda `'SUPORTE'`. Portanto, `app.current_scope` sozinho **não** isola credenciais contra esses subpapéis. A proteção contra `FUNCIONARIO`, `COORDENADOR` e `ESTOQUISTA` em `integrator_asaas_accounts` e `integrator_asaas_customers` opera em **duas camadas**: RBAC (`billing:asaas:manage`) **e** checagem de `users.role` via `app.current_actor_id` (possibilitada por `users_self_read`) nas policies abaixo.

- **`integrator_asaas_accounts`**:
  - `integrator_asaas_accounts_tenant_all`: `FOR ALL` quando `app.current_scope = 'INTEGRADOR'`, `organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid` **e** `EXISTS (SELECT 1 FROM "users" u WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid AND u."role" = 'INTEGRADOR')` (em `USING` e `WITH CHECK`).
  - `integrator_asaas_accounts_gestor_portfolio`: `FOR ALL` quando `app.current_scope = 'GESTOR'`, `EXISTS (SELECT 1 FROM "users" u WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid AND u."role" = 'GESTOR')` **e** `EXISTS (SELECT 1 FROM "organizations" o WHERE o."id" = "integrator_asaas_accounts"."organization_id" AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)` — **presente tanto em `USING` quanto em `WITH CHECK`** (impede Gestor de inserir/mover registro para integrador fora da carteira).
  - `integrator_asaas_accounts_suporte_all`: `FOR ALL` quando `app.current_scope = 'SUPORTE'` **e** `EXISTS (SELECT 1 FROM "users" u WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid AND u."role" = 'SUPORTE')`.
  - `integrator_asaas_accounts_system_all`: `FOR ALL` quando `app.current_scope = 'SYSTEM'` (webhook e revisão pré-fechamento).
- **`integrator_asaas_customers`**:
  - `tenant_all` (`role = 'INTEGRADOR'` no tenant), `suporte_all` (`role = 'SUPORTE'`), `system_all` (`SYSTEM`).

#### Restrição obrigatória nas policies existentes (anti-vazamento S1-2 / S1-4)
A migration deve recriar com `DROP POLICY` + `CREATE POLICY`:
- Em [20261126171500_f17_gestor_portfolio_rls_policies/migration.sql](file:///c:/apps/khroma/prisma/migrations/20261126171500_f17_gestor_portfolio_rls_policies/migration.sql):
  - **`charges_gestor_portfolio`**: adicionar `AND "charges"."channel" <> 'INTEGRADOR_ASAAS'`.
  - **`charge_items_gestor_portfolio`**: adicionar `AND EXISTS (SELECT 1 FROM "charges" c WHERE c."id" = "charge_items"."charge_id" AND c."channel" <> 'INTEGRADOR_ASAAS')`.
- Em [20261213110000_f36_6_rls_closing_and_acceptance_proof/migration.sql](file:///c:/apps/khroma/prisma/migrations/20261213110000_f36_6_rls_closing_and_acceptance_proof/migration.sql#L149-L157):
  - **`audit_logs_gestor_integrators_read`**: adicionar `AND "audit_logs"."action" NOT IN ('GENERATE_INTEGRADOR_ASAAS_CHARGE', 'REGENERATE_INTEGRADOR_ASAAS_CHARGE', 'MARK_INTEGRADOR_ASAAS_CHARGE_PAID', 'MANUAL_PAY_INTEGRADOR_ASAAS_CHARGE', 'REFUND_INTEGRADOR_ASAAS_CHARGE', 'SYNC_INTEGRADOR_ASAAS_CHARGE', 'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE')` para que o `GESTOR` nunca leia `totalAmount` de parcelas `INTEGRADOR_ASAAS` via histórico de auditoria.

> **Nota sobre `commercial-terms-commitment-check.ts` e `integrator-account-terms-unlock.ts`:** essas duas verificações usam `tx.charge.count` sem filtrar `channel`. Por decisão explícita, **mantêm-se sem filtro** (uma parcela `INTEGRADOR_ASAAS` emitida/paga continua sinalizando compromisso comercial ativo na conta).

---

## 3. RBAC, Variáveis de Ambiente e Segurança (R-24, R-30, R-31, R-39, R-40)

### 3.1 Matriz RBAC (R-09)
Adicionar a permissão atômica `'billing:asaas:manage'` em [permissions.ts](file:///c:/apps/khroma/src/server/permissions.ts) e atribuir em [role-permissions.ts](file:///c:/apps/khroma/src/server/role-permissions.ts):

| Papel | `billing:asaas:manage` | Escopo de dados permitido | Trocar p/ `SANDBOX` | Gerar/Regenerar/Baixar parcela | Copiar link já gerado |
|---|:-:|:-:|:-:|:-:|:-:|
| `SUPORTE` | ✅ | Todos os integradores | ✅ | ❌ | ❌ |
| `GESTOR` | ✅ | Apenas integradores com `managerId === session.organizationId` | ❌ | ❌ | ❌ |
| `INTEGRADOR` | ✅ | Apenas `session.organizationId` (ignora qualquer `organizationId` enviado no payload) | ❌ | ✅ | ✅ |
| `FUNCIONARIO` | ❌ | Própria organização (leitura apenas) | ❌ | ❌ | ✅ |
| `ESTOQUISTA` / `COORDENADOR` | ❌ | Sem acesso | ❌ | ❌ | ❌ |

### 3.2 Trava Anti-IDOR (R-39)
- Nos serviços de conta Asaas (`integrator-asaas-account-service.ts`, `integrator-asaas-test-charge-service.ts`):
  - Se `session.role === 'INTEGRADOR'`: o `targetOrgId` é **sempre** `session.organizationId` (parâmetro vindo do cliente é ignorado/rejeitado se divergir).
  - Se `session.role === 'GESTOR'`: valida `organization.managerId === session.organizationId` no banco antes de operar.
  - Se `session.role === 'SUPORTE'`: permitido para qualquer organização `PARCEIRA` com usuário `INTEGRADOR`.
- Nos serviços de parcela (`integrator-asaas-charge-service.ts`, `integrator-asaas-manual-pay-service.ts`, `integrator-asaas-sync-service.ts`): filtram sempre por `organizationId: session.organizationId` e `channel: 'INTEGRADOR_ASAAS'`.

### 3.3 Segredos, Variáveis de Ambiente e URLs Asaas v3
- **Nenhuma chave por integrador na Vercel.** Tudo fica criptografado no banco via `encryptField` / `decryptField` ([encrypt.ts](file:///c:/apps/khroma/src/lib/encrypt.ts)), reutilizando `FIELD_ENCRYPTION_KEY` (AES-256-GCM).
- **`.env.example`:** adicionar apenas `APP_URL=""` (URL pública canônica para compor `${APP_URL}/api/webhooks/asaas/${webhookSlug}`, com fallback `https://${process.env.VERCEL_URL}` somente se `APP_URL` estiver vazia em preview). Se ambas faltarem, falha explícita com mensagem clara ao tentar configurar webhook. **Atenção:** Deployment Protection da Vercel bloqueia webhooks externos em previews; `APP_URL` em homologação/produção deve apontar para domínio público liberado.
- **Base URLs Asaas v3 por `IntegratorAsaasAccount.environment`** (nunca guiadas por `NODE_ENV`):
  - `PRODUCTION` → `https://api.asaas.com/v3`
  - `SANDBOX` → `https://api-sandbox.asaas.com/v3` *(sem `/api/` — o sufixo `/api/v3` pertencia ao domínio antigo `sandbox.asaas.com`)*
- **Sanitização de logs e erros (R-31):** `apiKey` e `webhookToken` jamais aparecem em logs (`logger.ts`), `AuditLog`, respostas HTTP ou `lastError`.

### 3.4 Isolamento do Pooler em Serverless (R-40)
- `executeSystemTransaction` e `executeTenantTransaction` usam timeout curto (10s) sobre pooler transaction mode.
- **Regra obrigatória:** **nenhuma chamada `fetch()` ao Asaas pode rodar dentro de uma transação Prisma**. Todo fluxo segue o padrão **leitura curta (DB) → HTTP externo (timeout 5s) → escrita curta (DB)**.

---

## 4. Regras de Domínio e Fluxos Técnicos (Ponto a Ponto)

### 4.1 Cálculo de `totalAmount`, Itens e Numeração `x/y`
- **`totalAmount`:** obtido via `loadFaturableAccount` ([faturable.ts](file:///c:/apps/khroma/src/modules/billing/server/faturable.ts)), que já aplica `IntegratorMarginConfig` ativa para o consumidor.
- **Itens gravados:** cria `ChargeItem`s de `SERVICO`/`COMODATO` (sem item `FEE`, pois `getOperationalFee('INTEGRADOR_ASAAS') === 0`).
- **Sem regra dos 3 ciclos B2B:** o canal `INTEGRADOR_ASAAS` **não** reutiliza `planConsumerCharge` ([consumer-cycle-rules.ts](file:///c:/apps/khroma/src/modules/billing/domain/consumer-cycle-rules.ts)). Ele sempre emite a parcela cheia mensal (corrente ou atrasada), sem bloquear a 2ª parcela pelo status da 1ª licença B2B e sem pró-rata.
- **Fórmula determinística de `installmentNumber / totalInstallments`:**
  - `totalInstallments` = `ConsumerAccount.contractTermMonths` (padrão `24`, podendo ser `24`/`36`/`48`).
  - **Mês-âncora (`startPeriod`):** mês (`AAAA-MM`) do `enabledAt` mais antigo entre os `ContractItem`s ativos da conta; se nenhum possuir `enabledAt`, fallback para o mês de `ConsumerAccount.createdAt`.
  - `installmentNumber` = `(diferença em meses inteiros entre competência da Charge e startPeriod) + 1` (mínimo `1`).
  - **Snapshot imutável:** gravados na `Charge` no momento da criação (`installmentNumber`, `totalInstallments`, `installmentLabel`) e preservados na regeneração da mesma competência.
- **Formato de `installmentLabel` (≤ 200 chars, sem `"Khroma"`):**
  - Ex.: `"<Nome Integrador> — <Nome Cliente> — Parcela 4/24 (comp. 01/2027)"`.
  - Mesmo texto curto enviado em `description` no Asaas e exibido na lista do Integrador e no detalhe do fechamento.

### 4.2 Conexão da Conta, Webhook Automático e Teste Pix R$ 5,00
1. **Conectar / Atualizar chave** (`integrator-asaas-account-service.ts`):
   - Faz `trim()` da chave; verifica permissão `billing:asaas:manage` + escopo anti-IDOR; troca de `environment` para `SANDBOX` exige `session.role === 'SUPORTE'`.
   - Fora de transação: chama `GET /v3/myAccount`.
     - HTTP `401`/`403` → grava `status: 'INVALID_KEY'`, retorna mensagem clara (*"Chave inválida ou copiada incompleta. Confira no painel do Asaas."*).
     - Resposta indicando conta ainda não aprovada/bloqueada para cobrança → grava `status: 'ACCOUNT_PENDING'`.
     - Sucesso → prossegue para registro do webhook.
   - Chama `GET /v3/webhooks` (verifica teto de 10 webhooks da conta). Se já existir webhook apontando para `${appUrl}/api/webhooks/asaas/${webhookSlug}`, atualiza/reaproveita; caso contrário, se houver `< 10`, cria com `POST /v3/webhooks` enviando `authToken` de 48 chars (`randomBytes(24).toString('hex')`) e eventos: `PAYMENT_RECEIVED`, `PAYMENT_CONFIRMED`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_DELETED`. Falha nessa etapa grava `status: 'WEBHOOK_ERROR'`.
   - Salva `apiKeyEncrypted`, `apiKeyLast4`, `webhookId`, `webhookTokenEncrypted`, `status: 'CONNECTED'`, `lastValidatedAt`, `lastError: null`, e audita em `AuditLog` (sem gravar a chave).
2. **Desconectar / Revogar:**
   - Tenta `DELETE /v3/webhooks/{webhookId}` (best-effort; ignora 401/404 se chave já revogada no Asaas).
   - Marca `status: 'DISCONNECTED'`, limpa `apiKeyEncrypted`, `webhookTokenEncrypted`, `webhookId` e `apiKeyLast4`, e audita.
3. **Teste real opcional — Pix R$ 5,00** (`integrator-asaas-test-charge-service.ts`):
   - Cria ou reaproveita customer do próprio Integrador na conta dele; chama `POST /v3/payments` com `billingType: 'PIX'`, `value: 5.00`, `dueDate: hoje`, `externalReference: "khroma_test:<asaasAccount.id>"`, `description: "Teste de conexao — <Nome Integrador>"`.
   - Salva `lastTestChargeId` e devolve QR Code / link (`invoiceUrl`) orientando o Integrador a pagar **de outra conta bancária** para confirmar visualmente que o recebedor é ele mesmo.
   - Quando chega o webhook `PAYMENT_RECEIVED` com `externalReference === "khroma_test:<asaasAccount.id>"`, após fetch-back confirma e grava `lastTestConfirmedAt` **sem** criar `Charge` nem `OperationalFeeEntry`.

### 4.3 Geração de Link, Parcela Atrasada, WhatsApp e Regeneração
1. **Pré-validações antes do HTTP:**
   - Conta `IntegratorAsaasAccount` com `status === 'CONNECTED'`.
   - Competência `period` deve ser `<= mês corrente` (rejeita meses futuros).
   - Valor mínimo do Asaas: `totalAmount >= 5.00` (rejeita com mensagem clara se abaixo do piso).
   - **Resolvedor canônico de CPF/CNPJ do consumidor:** prioridade `documentEncrypted` (descriptografado via `decryptField`) → `document` → `responsibleCpfEncrypted` (descriptografado), validando dígitos verificadores (CPF 11 / CNPJ 14). Se faltar, retorna erro guiado orientando completar o cadastro do cliente.
2. **Anti-duplicidade (lock antes do HTTP):**
   - Em transação curta: trava por `(consumerAccountId, period)` (advisory lock ou checagem de cobrança ativa). Se já houver `Charge` `EMITIDA`/`VENCIDA` com `asaasInvoiceUrl`, devolve o link e a mensagem prontos sem chamar `POST /v3/payments`.
   - Caso não haja cobrança ativa, cria a `Charge` (`channel: 'INTEGRADOR_ASAAS'`, `status: 'EMITIDA'`, `isSandbox: account.environment === 'SANDBOX'`, `confirmedBy: null`, `installmentNumber`, `totalInstallments`, `installmentLabel`) ainda com `asaasChargeId: null`.
   - Fora da transação:
     - Garante `IntegratorAsaasCustomer` (se não existir para `(asaasAccountId, consumerAccountId)`, cria via `POST /v3/customers` e persiste).
     - Em retry (se `Charge` já existia sem `asaasChargeId`), consulta antes `GET /v3/payments?externalReference=<charge.id>` validando **`charge.isSandbox === (account.environment === 'SANDBOX')`** (evita misturar cobrança de sandbox e produção) para recuperar eventual cobrança criada antes de queda de rede.
     - Para **parcela atrasada** (vencimento original `< hoje`): envia `dueDate = max(vencimentoOriginal, hoje)` (ou nova data `>= hoje` escolhida pelo Integrador no modal), preservando a competência original em `Charge.period` e `installmentLabel`.
     - Chama `POST /v3/payments` com `billingType: 'UNDEFINED'` (Pix/boleto/cartão na página do Asaas), `value: charge.totalAmount`, `dueDate`, `description: installmentLabel`, `externalReference: charge.id`.
     - Traduz erros `errors[].description` do Asaas para pt-BR claro (ex.: cartão indisponível em conta recém-aprovada).
   - Em transação curta: grava `asaasChargeId`, `asaasInvoiceUrl`, `lastSyncedAt` e audita.
3. **Mensagem pronta para WhatsApp (template puro em `integrator-asaas-rules.ts`):**
   - Inclui nome do Integrador, nome do cliente/contrato, parcela `x/y` (competência), valor, resumo dos equipamentos/serviços e link clicável (`asaasInvoiceUrl`). **Nunca** menciona `"Khroma"`.
4. **Regenerar cobrança** (quando valor ou vencimento mudar):
   - Permitido apenas para `status IN ('EMITIDA', 'VENCIDA')` (nunca `PAGA` nem `ESTORNADA`).
   - Chama `DELETE /v3/payments/{asaasChargeId}` fora da transação (se Asaas recusar porque já foi paga, faz fetch-back e converte em quitação Asaas `ASAAS_SYNC`).
   - Marca a `Charge` anterior como `CANCELADA` e cria nova `Charge` preservando os mesmos `period`, `installmentNumber`, `totalInstallments` e `installmentLabel` (atualizado apenas no texto se valor mudou). A cancelada nunca gera taxa.

### 4.4 Webhook Dedicado (`POST /api/webhooks/asaas/[slug]/route.ts`)
Sequência estrita em 3 fases (nunca segura conexão do pooler durante HTTP — R-40):
1. **Fase A — Leitura curta + Autenticação (DB):**
   - `executeSystemTransaction`: busca `IntegratorAsaasAccount` por `webhookSlug`. Se não encontrada ou `webhookTokenEncrypted` nulo → HTTP `401`.
   - Descriptografa `webhookTokenEncrypted` e `apiKeyEncrypted`; valida header `asaas-access-token` com `timingSafeEqual`. Falha → HTTP `401`.
   - Valida payload Zod e checa se `eventId` já existe em `AsaasEvent` com `outcome` terminal (`PROCESSED`, `IGNORED`, `VERIFICATION_FAILED`, `TEST_CONFIRMED`) → HTTP `200 { outcome: 'DUPLICATE' }`.
2. **Fase B — Fetch-Back HTTP fora da transação (R-30):**
   - Obrigatório tanto para **pagamento** (`PAYMENT_RECEIVED`, `PAYMENT_CONFIRMED`) quanto para **estorno/chargeback/exclusão** (`PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_DELETED`).
   - Usa `apiKey` descriptografada **daquele integrador** e `baseUrl` do ambiente (`account.environment`), timeout 5s.
   - Se erro de rede / timeout / HTTP `5xx` / `429`: **não** grava `AsaasEvent` e retorna HTTP `503` para que o Asaas faça retry.
   - Se `payment.externalReference === "khroma_test:<account.id>"`: confirma status `RECEIVED`/`CONFIRMED` e segue para Fase C gravando `lastTestConfirmedAt` + `AsaasEvent(outcome: 'TEST_CONFIRMED')`.
3. **Fase C — Escrita curta + Trava anti-IDOR (DB):**
   - `executeSystemTransaction`:
     - Insere `AsaasEvent` (`eventId`, `type`, `payloadHash`, `organizationId: account.organizationId`, `environment: account.environment`) protegido contra corrida concorrente:
       ```ts
       try {
         event = await tx.asaasEvent.create({ data: { eventId, type, payloadHash, organizationId: account.organizationId, environment: account.environment } });
       } catch (error) {
         if (isUniqueConstraintError(error)) return { outcome: 'DUPLICATE' };
         throw error;
       }
       ```
     - Busca `Charge` estritamente com `where: { asaasChargeId, organizationId: account.organizationId, channel: 'INTEGRADOR_ASAAS' }` (nunca toca `ClosingReport`, `ClosingComplementCharge`, `ComodatoInstallment` ou `Charge` de outro canal/tenant — **R-39**).
     - **`PAYMENT_RECEIVED` ou `PAYMENT_CONFIRMED`** (cartão confirma antes de liquidar em 30 dias — ambos dão baixa na 1ª chegada; o segundo retorna `IGNORED` idempotente):
       - Aceita `paidValue >= Number(charge.totalAmount)` (cobre juros/multa pagos pelo cliente no Asaas). **Não** reutilizar `isAmountMismatch`/`checkPaidAmountMismatch` de `src/modules/billing/server/asaas-amount-guard.ts` diretamente (pois ela rejeita `paidValue > totalAmount` e grava `'ASAAS_PAYMENT_AMOUNT_MISMATCH'`). Se `paidValue < totalAmount`, grava a ação dedicada `AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE` em `AuditLog` (excluída da policy `audit_logs_gestor_integrators_read`) sem quitar.
       - Atualiza `status: 'PAGA'`, `paidAt`, `settlementSource: 'ASAAS_WEBHOOK'`, `lastSyncedAt: now` (mantendo `confirmedBy: null`).
       - Se `charge.isSandbox === false`: cria `OperationalFeeEntry(kind: 'APURADA', amount: 2.00)` (idempotente por `[chargeId, kind]`).
       - Audita com ação dedicada `MARK_INTEGRADOR_ASAAS_CHARGE_PAID`.
     - **`PAYMENT_REFUNDED` ou `PAYMENT_CHARGEBACK_REQUESTED`:**
       - Só aplica `ESTORNADA` se **`charge.status === 'PAGA'` e `charge.settlementSource IN ('ASAAS_WEBHOOK', 'ASAAS_SYNC')`** (senão retorna `'IGNORED'`).
       - Confere no resultado do fetch-back se o status no Asaas é realmente `REFUNDED`, `CHARGEBACK_REQUESTED` ou `CHARGEBACK_DISPUTE`.
       - Atualiza `Charge.status = 'ESTORNADA'`, `lastSyncedAt: now`.
       - **Não** cria `OperationalFeeEntry(ESTORNO)`, **não** revoga `ContractItem`, **não** mexe em `ClosingReport`. Audita com ação dedicada `REFUND_INTEGRADOR_ASAAS_CHARGE`.
     - **`PAYMENT_DELETED`:**
       - **Nunca** sobrescreve cobrança `PAGA` (especialmente baixa `MANUAL`), `CANCELADA` (regeneração) nem `ESTORNADA` — nesses casos retorna `'IGNORED'`.
       - Apenas se `charge.status IN ('EMITIDA', 'VENCIDA')` (e fetch-back confirmar `deleted: true`), atualiza para `status: 'CANCELADA'`, `lastSyncedAt: now`, e audita (`SYNC_INTEGRADOR_ASAAS_CHARGE`).

### 4.5 Revisão sob Demanda ("Atualizar status") e Pré-Fechamento em Lote
- **Por linha:** fora da transação, chama `GET /v3/payments/{asaasChargeId}` com a chave do Integrador e aplica a mesma transição idempotente do webhook com `settlementSource: 'ASAAS_SYNC'`.
- **Em lote (botão "Atualizar status" da lista do mês e pré-fechamento):**
  - Executa **fora** da transação Prisma de `generateClosingReport` (R-40).
  - Consulta paginada no Asaas (`GET /v3/payments?limit=100&offset=...`) abrangendo cobranças pagas (`RECEIVED`, `CONFIRMED`, `RECEIVED_IN_CASH`) e estornadas (`REFUNDED`, `CHARGEBACK_REQUESTED`), cruzando por `externalReference` com as `Charge`s em aberto (`EMITIDA`, `VENCIDA`, `PAGA`) daquele Integrador.
  - Em `closing-report-batch-service.ts`: executa com budget de tempo por integrador (ex.: 4s) e comportamento best-effort auditado — se a chave de um integrador estiver inválida ou der timeout, registra aviso no retorno do lote sem travar o fechamento dos demais integradores.
  - Atualiza `lastSyncedAt` das cobranças checadas e `IntegratorAsaasAccount.lastSyncAt`.

### 4.6 Baixa Manual em `INTEGRADOR_ASAAS`
- Serviço próprio: `integrator-asaas-manual-pay-service.ts` (não mistura com `OWN`).
- Payload: `{ chargeId, method: 'DINHEIRO' | 'PIX_DIRETO' | 'TRANSFERENCIA' | 'OUTRO', reason }`.
- Fluxo:
  1. Leitura curta: confirma `organizationId === session.organizationId`, `channel === 'INTEGRADOR_ASAAS'`, `status IN ('EMITIDA', 'VENCIDA')`.
  2. Fora da transação (se houver `asaasChargeId`): chama `DELETE /v3/payments/{asaasChargeId}`.
     - Se o Asaas **recusar** o cancelamento, faz fetch-back imediato: se constar `RECEIVED`/`CONFIRMED`/`RECEIVED_IN_CASH`, converte em quitação Asaas (`settlementSource: 'ASAAS_SYNC'`, cria `OperationalFeeEntry(APURADA)` se `isSandbox: false`) e retorna aviso claro: *"O cliente acabou de pagar este link no Asaas — baixa registrada como pagamento Asaas."*
  3. Escrita curta: se cancelou no Asaas (ou se ainda não tinha `asaasChargeId`), marca `status: 'PAGA'`, `paidAt: now`, `settlementSource: 'MANUAL'`, `manualPaymentMethod: method`, `confirmationReason: reason`, `confirmedBy: null`, e audita (quem, quando, meio, motivo). **Zero** taxa operacional.

### 4.7 Fechamento Mensal (`ClosingReport`)
- Em `closing-report-generation-service.ts`: **antes** de abrir a transação principal do fechamento, executa uma leitura curta (`SUPORTE`) para obter a conta `IntegratorAsaasAccount`; se estiver `CONNECTED`, roda `syncIntegratorAsaasPayments(integratorId)` **fora** da transação (R-40). Qualquer falha/timeout é registrada em `AuditLog` como aviso sem bloquear a geração do fechamento.
- `buildFeeLines` ([closing-report-fee-lines-service.ts](file:///c:/apps/khroma/src/modules/billing/server/closing-report-fee-lines-service.ts)) continua apurando `channel: 'ASAAS'` (legado), reaproveita o mesmo `Set` `billedChargeIds` (já calculado com `excludeReportId` nas linhas 22–41) e o **repassa** para `closing-integrator-asaas-fee-lines.ts`:
  - Filtro: `organizationId`, `channel: 'INTEGRADOR_ASAAS'`, `isSandbox: false`, `status: 'PAGA'`, `settlementSource: { in: ['ASAAS_WEBHOOK', 'ASAAS_SYNC'] }`, `deletedAt: null`, e `id NOT IN billedChargeIds`.
  - **Sem** filtro de janela `paidAt > previousReport.generatedAt` e **sem** exigir `ChargeItem(type: 'FEE')`.
  - Grava `installmentLabel` e `feeChargePaidAt` na `ClosingReportLine` (sem expor `Charge.totalAmount`).
- **Exibição (UI e impressão):**
  - Resumo destacado: `"Taxas operacionais Asaas: N parcelas pagas × R$ 2,00 = R$ X,XX"`.
  - Detalhe linha a linha: cliente, contrato, parcela `x/y`, competência e data do pagamento Asaas, com aviso fixo *"Taxas operacionais não são contestáveis nem estornáveis"*.
  - Na tela de resolução de contestação de licença (Gestor/SUPORTE — `src/app/painel/components/resolve-dispute-form.tsx`): exibir nota informando que deferir contestação de licença **não** remove a taxa Asaas associada.
  - CSV consolidado (`src/modules/billing/domain/closing-csv-rules.ts`) permanece inalterado (conforme decisão do produto).

---

## 5. Blindagem de Queries e Serviços Existentes (26 Pontos Obrigatórios)

Todos os arquivos abaixo foram verificados diretamente no código real e **precisam** ser isolados contra `INTEGRADOR_ASAAS` (além da policy `audit_logs_gestor_integrators_read` descrita em §2.4):

| # | Arquivo | Linha(s) verificada(s) | Problema atual | Ajuste obrigatório |
|---|---|---|---|---|
| 1 | `src/modules/billing/server/closing-report-first-license-lines.ts` | L16–L23 | Busca `PAGA` com `confirmedBy != null OR boletoSentAt != null` sem filtrar `channel` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 2 | `src/modules/distribution/server/distribution-activation-seeds.ts` | L44–L50 | Mesma query sem filtrar `channel` — corromperia `DistributionRun` pagando repasse sobre receita do Integrador | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 3 | `src/modules/billing/server/prior-paid-charges.ts` | L13–L19 | `countPriorPaidCharges` conta todas as `PAGA` (quebra regra P3 / `isActivationCharge`) | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 4 | `src/modules/billing/server/activation-unlock.ts` | L18–L24 | Parcela aberta em `INTEGRADOR_ASAAS` travaria desbloqueio de `AccessBlock(CONTA)` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 5 | `src/modules/billing/server/consumer-charge-generation-service.ts` | L31–L35 | Colisão de `period` e distorção de `sequence` em contas com `INTEGRADOR_ASAAS` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 6 | `src/modules/billing/server/charge-batch-account-service.ts` | L33–L56 | Mesma colisão de `period` / `sequence` no lote legado | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 7 | `src/modules/billing/server/faturamento-integrator-cards-repository.ts` | L64–L82 | `openCharges` e `paidCounts` inflam indicadores do SUPORTE | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` em ambas |
| 8 | `src/modules/billing/server/faturamento-panel-repository.ts` | L9–L19, L87–L90 | `buildChargeWhere` (inclui `groupBy _sum: totalAmount`) e `paidCountRows` expõem valores de `INTEGRADOR_ASAAS` ao Gestor/SUPORTE | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` em `buildChargeWhere` e `paidCountRows` |
| 9 | `src/modules/billing/server/asaas-payment-application-service.ts` | L22–L25 | Webhook global busca `findUnique({ asaasChargeId })` sem excluir `INTEGRADOR_ASAAS` | Retornar `'IGNORED'` se `charge.channel === 'INTEGRADOR_ASAAS'` |
| 10 | `src/modules/billing/server/asaas-refund-application-service.ts` | L18–L21 | Webhook global poderia estornar taxa e revogar serviços de `INTEGRADOR_ASAAS` | Retornar `'IGNORED'` se `charge.channel === 'INTEGRADOR_ASAAS'` |
| 11 | `src/modules/billing/server/consumer-charge-lifecycle-service.ts` | L22–L59 | `cancelCharge` cancelaria `INTEGRADOR_ASAAS` só no banco, deixando link aberto no Asaas | Incluir `channel` no `select`; recusar `INTEGRADOR_ASAAS` direcionando para regeneração/cancelamento integrado |
| 12 | `src/modules/billing/domain/access-evaluation-rules.ts` + `src/modules/billing/server/access-state.ts` | L3–L8, L41–L55 / L19–L35 | `evaluateAccess` não distingue canal: abriria `AccessBlock(CONTA)` para `INTEGRADOR_ASAAS` | Passar `blockEligible: charge.channel !== 'INTEGRADOR_ASAAS'` em `ChargeSnapshot` (continua marcando `VENCIDA`, mas pula `contaBlocks`) |
| 13 | `src/modules/billing/server/support-billing.ts` | L26–L33 | `listSupportBilling` carrega todas as `Charge` (com `totalAmount`) para `charges-table.tsx` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 14 | `src/modules/hierarchy/server/support-overview-read.ts` | L44, L66–L71 | `groupBy` de `_sum: { totalAmount }` e subconsulta `charges` somam/exibem `INTEGRADOR_ASAAS` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 15 | `src/modules/billing/server/gestor-financial-360-read.ts` | L49–L54 | `groupBy` de `_sum: { totalAmount }` do Gestor sem filtro em query (dupla camada com RLS) | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 16 | `src/modules/billing/server/integrator-history-repository.ts` | L25–L38, L65–L89 | `activationWhere`, `chargeCount`, `auditCount` (`auditWhere` em `findIntegratorHeaderRaw`), aba `'cobrancas'` e aba `'auditoria'` não excluem `INTEGRADOR_ASAAS` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` nas queries de `charge` e excluir as 7 ações `*_INTEGRADOR_ASAAS_*` tanto em `auditWhere` (`findIntegratorHeaderRaw`) quanto na aba `'auditoria'` |
| 17 | `src/modules/equipment/server/stock-tracking-detail-repository.ts` | L17–L35 | `fetchDetailCharges` seleciona `totalAmount` vinculado a `contractItemId` sem filtrar `channel` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 18 | `src/modules/equipment/server/stock-tracking-hydrate-repository.ts` | L57–L76 | Mesma leitura de `Charge` vinculada sem filtrar `channel` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 19 | `src/modules/billing/server/activation-charge-tx-service.ts` | L38–L42 | `activeCharges` sem filtro `channel` faz `ensureActivationChargeInTx` / `collectBilledSets` tratarem parcela `INTEGRADOR_ASAAS` como ativação | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 20 | `src/modules/billing/server/activation-draft-sync.ts` | L71–L75 | Mesma query de rascunho de ativação sem filtro `channel` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 21 | `src/modules/billing/server/request-service-first-boleto-service.ts` | L80–L83 | Mesma query de solicitação de 1º boleto sem filtro `channel` | Adicionar `channel: { not: 'INTEGRADOR_ASAAS' }` |
| 22 | `src/modules/contracts/server/integrator-account-detail-read-service.ts` + `integrator-panel-read-service.ts` + `integrator-panel-selects.ts` + `src/app/painel/consumidores/activation-serialization.ts` | L47–L51 / L55–L60 / L32–L48 / L45–L47 | `CHARGE_SELECT` não seleciona `channel`; `buildAccountActivation` soma `INTEGRADOR_ASAAS` em `totalPaidOnAccount` e trata `split === 'UNICO'` como ativação | Selecionar `channel` e filtrar `channel !== 'INTEGRADOR_ASAAS'` em `buildAccountActivation` e `integrator-panel-read-service.ts` |
| 23 | `src/app/painel/financeiro/finance-panel-serialization.ts` + `components/integrator-monthly-summary.tsx` | L20–L68 / L24–L26 | `countPaidByAccount` conta `INTEGRADOR_ASAAS` como paga prévia, distorcendo `isFirstLicense`, `canReportPayment`, `canMarkPaid` e `activationStep` | Filtrar `channel !== 'INTEGRADOR_ASAAS'` na contagem de ativação e no resumo mensal B2B |
| 24 | `src/modules/billing/server/send-activation-boleto-service.ts` | L66–L99 | `findFirst` não filtra `channel`; como `split` tem `@default(UNICO)`, `canSendBoleto` permite enviar boleto de 1ª licença B2B sobre parcela `INTEGRADOR_ASAAS` | Incluir `channel` no `select` e recusar `charge.channel === 'INTEGRADOR_ASAAS'` antes de qualquer mutação (extrair guarda se ultrapassar 100 linhas) |
| 25 | `src/modules/billing/server/report-activation-payment-service.ts` | L32–L59 | Mesmo risco de sequestro de parcela `INTEGRADOR_ASAAS` no relato manual de 1ª licença | Incluir `channel` no `select` e recusar `charge.channel === 'INTEGRADOR_ASAAS'` |
| 26 | `src/modules/billing/server/confirm-activation-payment-service.ts` | L33–L69 | Mesmo risco: gravaria `confirmedBy: 'SUPORTE_MANUAL'`, ativaria serviços e contaminaria 1ª licença/distribuição | Incluir `channel` no `select` e recusar `charge.channel === 'INTEGRADOR_ASAAS'` |

> **Nota cosmética (sem risco de segurança):** `src/modules/billing/server/consumer-charge-mark-paid-service.ts:40-44` já bloqueia `INTEGRADOR_ASAAS` (exige `channel === 'OWN'`), mas a mensagem cita apenas `"Canal Asaas: a quitação chega automaticamente pelo webhook."`. Ajustar apenas se oportuno na Fatia 3.

---

## 6. Mapa de Arquivos e Limites R-03 (STE-DEV `3.4.1`)

Todos os arquivos seguem os gates de [eslint.config.mjs](file:///c:/apps/khroma/eslint.config.mjs): **100 linhas significativas** padrão, **80** em `*-action.ts`, **150** em `*-repository.ts`, **60** em `domain/*.ts`, **15** em `index.ts`, **120** em testes (`complexity` ≤ 15 prod / ≤ 5 testes lineares). Atenção à `id-denylist` (proibido `item`, `info`, `helper`, `utils`, `temp`, `tmp`, `thing`, `doAction`, `handleData`, `processData`, `manageData`).

### 6.1 Arquivos Existentes Alterados

| Arquivo | Linhas sig. atuais | Limite R-03 | Papel da alteração |
|---|---:|---:|---|
| `prisma/schema.prisma` | declarativo | exceção | Enums, 2 novas tabelas, campos aditivos em `Charge`, `ClosingReportLine` e `AsaasEvent` |
| `prisma/migrations/<ts>_integrator_asaas/migration.sql` | novo SQL | — | DDL aditivo + RLS das novas tabelas (checando `users.role`) + atualização `charges_gestor_portfolio`, `charge_items_gestor_portfolio` e `audit_logs_gestor_integrators_read` |
| `.env.example` | 36 (total) | — | Adicionar `APP_URL=""` |
| `src/server/permissions.ts` | 56 | 100 | Adicionar `'billing:asaas:manage'` |
| `src/server/role-permissions.ts` | 59 | 100 | Conceder `'billing:asaas:manage'` a `SUPORTE`, `GESTOR`, `INTEGRADOR` |
| `src/modules/billing/domain/operational-fee-rules.ts` | 5 | 60 | Incluir `'INTEGRADOR_ASAAS'` em `ChargeChannelKind` (retorna `0`) |
| `src/modules/billing/domain/access-evaluation-rules.ts` | 55 | 60 | Campo opcional `blockEligible?: boolean` (≤ 58 linhas após ajuste) |
| `src/modules/billing/server/access-state.ts` | 71 | 100 | Enviar `channel` no `select` e `blockEligible` para `evaluateAccess` |
| `src/modules/billing/server/closing-report-fee-lines-service.ts` | 67 | 100 | Delegar apuração `INTEGRADOR_ASAAS` para `closing-integrator-asaas-fee-lines.ts` |
| `src/modules/billing/server/closing-report-generation-service.ts` | 67 | 100 | Chamar sync HTTP **antes** de `executeTenantTransaction` (best-effort auditado) |
| `src/modules/billing/server/closing-report-batch-service.ts` | 47 | 100 | Orçamento de tempo no sync pré-fechamento para não travar o lote |
| `src/modules/billing/server/closing-report-first-license-lines.ts` | 62 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/distribution/server/distribution-activation-seeds.ts` | 78 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/prior-paid-charges.ts` | 16 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/activation-unlock.ts` | 26 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/consumer-charge-generation-service.ts` | 47 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/charge-batch-account-service.ts` | 89 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/faturamento-integrator-cards-repository.ts` | 95 | 150 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/faturamento-panel-repository.ts` | 104 | 150 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` em `buildChargeWhere` e `paidCountRows` |
| `src/modules/billing/server/asaas-payment-application-service.ts` | 68 | 100 | Ignorar `INTEGRADOR_ASAAS` no webhook global |
| `src/modules/billing/server/asaas-refund-application-service.ts` | 75 | 100 | Ignorar `INTEGRADOR_ASAAS` no webhook global |
| `src/modules/billing/server/consumer-charge-lifecycle-service.ts` | 55 | 100 | Bloquear `cancelCharge` para `INTEGRADOR_ASAAS` |
| `src/app/painel/financeiro/components/charge-badges.tsx` | 39 | 100 | Mapa explícito dos 3 canais (`ASAAS`, `INTEGRADOR_ASAAS` → *"Asaas (sua conta)"*, `OWN`) |
| `src/app/painel/faturamento/charges-table.tsx` | 63 | 100 | Mapa explícito dos 3 canais |
| `src/app/painel/financeiro/components/charge-action-buttons.tsx` | 67 | 100 | Exibir ações próprias para `INTEGRADOR_ASAAS` (sem `CancelButton` legado) |
| `src/app/painel/components/resolve-dispute-form.tsx` | 49 | 100 | Aviso de que deferir contestação de licença não remove taxa Asaas |
| `src/modules/billing/server/support-billing.ts` | 30 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/hierarchy/server/support-overview-read.ts` | 82 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/gestor-financial-360-read.ts` | 51 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/integrator-history-repository.ts` | 133 | 150 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` e exclusão das 7 ações `*_INTEGRADOR_ASAAS_*` em `auditWhere` (`findIntegratorHeaderRaw`) e na aba `'auditoria'` |
| `src/modules/equipment/server/stock-tracking-detail-repository.ts` | 122 | 150 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/equipment/server/stock-tracking-hydrate-repository.ts` | 104 | 150 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/activation-charge-tx-service.ts` | 76 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/activation-draft-sync.ts` | 86 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/billing/server/request-service-first-boleto-service.ts` | 91 | 100 | Filtro `channel: { not: 'INTEGRADOR_ASAAS' }` |
| `src/modules/contracts/server/integrator-account-detail-read-service.ts` | 84 | 100 | Filtro `channel !== 'INTEGRADOR_ASAAS'` em `buildAccountActivation` |
| `src/modules/contracts/server/integrator-panel-read-service.ts` | 85 | 100 | Filtro `channel !== 'INTEGRADOR_ASAAS'` |
| `src/modules/contracts/server/integrator-panel-selects.ts` | 54 | 100 | Incluir `channel` em `CHARGE_SELECT` |
| `src/app/painel/consumidores/activation-serialization.ts` | 73 | 100 | Ignorar `INTEGRADOR_ASAAS` na contagem de ativação |
| `src/app/painel/financeiro/page.tsx` | 50 | 100 | Carregar status da conta Asaas e passar para banner/aba |
| `src/app/painel/financeiro/dto.ts` | 89 | 100 | Campos `installmentLabel`, `asaasInvoiceUrl`, `settlementSource`, `isSandbox`, `lastSyncedAt` (extrair novo arquivo DTO se passar de 100) |
| `src/app/painel/financeiro/finance-panel-serialization.ts` | 87 | 100 | Filtrar `INTEGRADOR_ASAAS` em `countPaidByAccount` (extrair função pura dedicada se passar de 100) |
| `src/app/painel/financeiro/report-serialization.ts` | 49 | 100 | Serializar `installmentLabel` e `feeChargePaidAt` nas linhas `FEE` |
| `src/app/painel/financeiro/components/financeiro-tabs.tsx` | 64 | 100 | Incluir aba/seção da conta Asaas e barra de sincronização |
| `src/app/painel/financeiro/components/charge-card.tsx` | 78 | 100 | Renderizar `installmentLabel`, `asaas-charge-link-button` e badge sandbox (decompor se passar de 100) |
| `src/app/painel/financeiro/components/report-card.tsx` | 76 | 100 | Embutir `report-asaas-fee-summary.tsx` (decompor se passar de 100) |
| `src/app/painel/financeiro/components/integrator-monthly-summary.tsx` | 58 | 100 | Separar contagem `INTEGRADOR_ASAAS` do resumo mensal B2B |
| `src/app/painel/financeiro/finance-raw-panel-types.ts` | 72 | 100 | Novos campos opcionais em `RawLine` e `RawCharge` |
| `src/app/painel/consumidores/raw-panel-types.ts` | 98 | 100 | Adicionar `channel?: string` em `RawCharge` (99 sig) |
| `src/modules/billing/server/send-activation-boleto-service.ts` | 99 | 100 | Recusar `channel === 'INTEGRADOR_ASAAS'` (extrair guarda se atingir 101) |
| `src/modules/billing/server/report-activation-payment-service.ts` | 77 | 100 | Recusar `channel === 'INTEGRADOR_ASAAS'` |
| `src/modules/billing/server/confirm-activation-payment-service.ts` | 89 | 100 | Recusar `channel === 'INTEGRADOR_ASAAS'` |
| `src/app/painel/faturamento/reports-table.tsx` | 51 | 100 | Suportar expansão do detalhe de taxas Asaas para `GESTOR`/`SUPORTE` |
| `src/app/painel/faturamento/report-table-row.tsx` | 81 | 100 | Botão/detalhe reutilizando `report-asaas-fee-summary.tsx` (extrair se passar de 100) |

### 6.2 Novos Arquivos Planejados (Um Arquivo = Um Papel)

#### Domínio e Infraestrutura Asaas
- `src/modules/billing/domain/integrator-asaas-rules.ts` (≤ 60): cálculo determinístico de `installmentNumber/totalInstallments`, `installmentLabel` (sem `"Khroma"`), template da mensagem WhatsApp, link `wa.me`, validação de competência (`<= mês corrente`), piso R$ 5,00, `dueDate` de atrasada e resolvedor de status.
- `src/modules/billing/server/integrator-asaas-http.ts` (≤ 90): resolução de `baseUrl` por `environment`, resolução de `APP_URL`, wrapper `fetch()` com timeout 5s, sanitização e tradução de erros Asaas v3 para pt-BR.
- `src/modules/billing/server/integrator-asaas-account-client.ts` (≤ 90): `getMyAccount`, `listWebhooks`, `createWebhook`, `updateWebhook`, `deleteWebhook`.
- `src/modules/billing/server/integrator-asaas-payment-client.ts` (≤ 100): `createCustomer`, `createPayment`, `getPayment`, `findPaymentsByReference`, `listPaymentsPage`, `deletePayment`.
- `src/modules/billing/server/integrator-asaas-document.ts` (≤ 60): resolvedor canônico de CPF/CNPJ do `ConsumerAccount` (`documentEncrypted` → `document` → `responsibleCpfEncrypted`).

#### Serviços de Aplicação e Rota de Webhook
- `src/modules/billing/server/integrator-asaas-account-service.ts` (≤ 100): conectar, validar, desconectar e trocar ambiente (`SANDBOX` só `SUPORTE`), com RBAC `billing:asaas:manage` e trava anti-IDOR.
- `src/modules/billing/server/integrator-asaas-test-charge-service.ts` (≤ 80): emitir Pix teste R$ 5,00 (`khroma_test:<id>`) e consultar status.
- `src/modules/billing/server/integrator-asaas-charge-service.ts` (≤ 100): gerar link (lock antes do HTTP + retry idempotente), retornar link existente, regenerar cobrança (`EMITIDA`/`VENCIDA`).
- `src/modules/billing/server/integrator-asaas-sync-service.ts` (≤ 100): revisão por linha e em lote paginado (usada pelo botão `"Atualizar status"` e pré-fechamento).
- `src/modules/billing/server/integrator-asaas-manual-pay-service.ts` (≤ 90): baixa manual com `DELETE /v3/payments/{id}` fora da transação e conversão automática em `ASAAS_SYNC` se já paga.
- `src/modules/billing/server/integrator-asaas-webhook-service.ts` (≤ 100): 3 fases (auth curta → fetch-back fora da transação → escrita curta com anti-IDOR, idempotência e estorno sem revogação).
- `src/modules/billing/server/closing-integrator-asaas-fee-lines.ts` (≤ 80): apuração de taxas `INTEGRADOR_ASAAS` (`isSandbox: false`, sem janela de data, sem `ChargeItem(FEE)`) preenchendo `installmentLabel` e `feeChargePaidAt`.
- `src/app/api/webhooks/asaas/[slug]/route.ts` (≤ 50): Route Handler do webhook dedicado por integrador (retorna `503` em erro transitório).

#### Frontend — Painel do Integrador (`src/app/painel/financeiro/components/`)
- `asaas-account-card.tsx` (≤ 100): passo a passo guiado para colar chave, exibir últimos 4 dígitos, status (`CONNECTED`, `INVALID_KEY`, `ACCOUNT_PENDING`, `WEBHOOK_ERROR`, `DISCONNECTED`), botão desconectar e teste Pix R$ 5,00.
- `asaas-health-banner.tsx` (≤ 60): alerta persistente no topo de `/painel/financeiro` sempre que `status !== 'CONNECTED'` (e banner explícito de modo `SANDBOX`).
- `asaas-charge-link-button.tsx` (≤ 90): fluxo em 2 passos seguro para mobile/iOS — 1º clique `"Gerar link Asaas"` (trava durante envio) → 2º clique síncrono `"Copiar mensagem"` + atalho `"Enviar no WhatsApp"` (`wa.me`). `FUNCIONARIO` vê apenas copiar/WhatsApp quando o link já existe.
- `asaas-manual-pay-modal.tsx` (≤ 90): modal de baixa manual (forma + motivo).
- `asaas-sync-bar.tsx` (≤ 80): resumo simples (`Recebido`, `Pendente`, `Em atraso`), carimbo `"Última atualização: ..."`, botão `"Atualizar status"` e aviso fixo: *"Exibe apenas parcelas geradas pelo KHROMA. Cobranças criadas direto no Asaas não aparecem aqui."*
- `report-asaas-fee-summary.tsx` (≤ 80): resumo `"Taxas operacionais Asaas: N parcelas pagas × R$ 2,00 = R$ X,XX"` + detalhe (cliente, contrato, parcela `x/y`, competência, data) sem valor da parcela e aviso de não contestabilidade.

#### Frontend — Onboarding Assistido (`src/app/painel/faturamento/components/`)
- `integrator-asaas-onboarding-panel.tsx` (≤ 100): acesso de **Gestor** (sua carteira) e **SUPORTE** (todos) para configurar/testar a conta Asaas do integrador e ver indicador de saúde da conexão; seletor de ambiente (`SANDBOX`) visível apenas para `SUPORTE`.

#### Server Actions (convenção plana `*-actions.ts` na raiz da rota; manter ≤ 80 linhas)
> Nota ESLint: `eslint.config.mjs:98` aplica o teto automático de 80 linhas em `files: ['**/server/*-action.ts']`. Por disciplina R-03, os arquivos planos abaixo também respeitarão o teto de 80 linhas significativas.
- `src/app/painel/financeiro/integrator-asaas-account-actions.ts` (≤ 80): conectar, desconectar, gerar Pix teste R$ 5,00.
- `src/app/painel/financeiro/integrator-asaas-charge-actions.ts` (≤ 80): gerar link, regenerar, revisar por linha/lote, baixa manual.
- `src/app/painel/faturamento/integrator-asaas-onboarding-actions.ts` (≤ 80): onboarding assistido (Gestor/SUPORTE) e troca de ambiente `SANDBOX` (`SUPORTE`).

#### Testes (`*.test.ts`, lineares, ≤ 120 linhas, `complexity ≤ 5`)
- Unitários: `integrator-asaas-rules.test.ts`, `integrator-asaas-document.test.ts`, `access-evaluation-rules` (novos casos de `blockEligible: false`), `operational-fee-rules` (`INTEGRADOR_ASAAS === 0`).
- Integração / caracterização: `integrator-asaas-webhook-service.test.ts` (anti-IDOR cross-tenant, fetch-back em pagamento e estorno, `PAYMENT_CONFIRMED` + `PAYMENT_RECEIVED` idempotente, `PAYMENT_DELETED` ignorando `PAGA`/`MANUAL`/`CANCELADA`, erro transitório `503`, `isSandbox: true` sem taxa, estorno sem `ESTORNO` e sem revogação, corrida concorrente `isUniqueConstraintError`, `paidValue > totalAmount` aceito e `< totalAmount` gravando `AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE`), `integrator-asaas-manual-pay-service.test.ts`, `closing-integrator-asaas-fee-lines.test.ts` (sem janela de data, exclui sandbox/manual, reuso de `billedChargeIds`), teste de isolamento dos 26 pontos blindados e regressão RLS do Gestor (inclusive `audit_logs_gestor_integrators_read`) e de `FUNCIONARIO`/`COORDENADOR`/`ESTOQUISTA`.

---

## 7. Plano de Execução por Fatias Verticais (Fase 3), Verificação e LGPD

### Fatia 1 — Fundação de Banco, RLS, RBAC e Blindagem dos 26 Pontos
- Migration aditiva (`prisma/schema.prisma` + SQL com RLS das novas tabelas checando `users.role`, restrição `channel <> 'INTEGRADOR_ASAAS'` nas policies `charges_gestor_portfolio`/`charge_items_gestor_portfolio` e exclusão das 7 ações `*_INTEGRADOR_ASAAS_*` em `audit_logs_gestor_integrators_read`).
- `APP_URL` em `.env.example`, permissão `billing:asaas:manage` em `permissions.ts`/`role-permissions.ts`.
- Blindagem dos 26 pontos da §5 + testes de caracterização (R-15) provando zero regressão no legado (`ASAAS`, `OWN`, 1ª licença, `DistributionRun`, `AccessBlock`, webhook global).

### Fatia 2 — Onboarding Assistido, Conexão Asaas e Webhook Dedicado
- `integrator-asaas-http.ts`, `integrator-asaas-account-client.ts`, `integrator-asaas-payment-client.ts`.
- `integrator-asaas-account-service.ts`, `integrator-asaas-test-charge-service.ts`, `integrator-asaas-webhook-service.ts` e rota `/api/webhooks/asaas/[slug]/route.ts`.
- UI de conexão/saúde em `/painel/financeiro` e onboarding assistido em `/painel/faturamento`.

### Fatia 3 — Geração de Link, Regeneração, Sync Sob Demanda e Baixa Manual
- `integrator-asaas-rules.ts`, `integrator-asaas-document.ts`, `integrator-asaas-charge-service.ts`, `integrator-asaas-sync-service.ts`, `integrator-asaas-manual-pay-service.ts`.
- UI em `/painel/financeiro/components/` (botão em 2 passos, WhatsApp, modal de baixa manual, barra de sincronização, badges dos 3 canais).

### Fatia 4 — Fechamento Mensal e Contestação
- `closing-integrator-asaas-fee-lines.ts` integrado em `closing-report-fee-lines-service.ts`, sync pré-fechamento em `closing-report-generation-service.ts` e budget em `closing-report-batch-service.ts`.
- UI `report-asaas-fee-summary.tsx` (sem valor da parcela) integrada em `/painel/financeiro` (`report-card.tsx`) e em `/painel/faturamento` (`reports-table.tsx` / `report-table-row.tsx`) para `GESTOR`/`SUPORTE`, além do aviso na tela de contestação (`resolve-dispute-form.tsx`).

### Gates Obrigatórios por Fatia
1. `rtk test` (suíte 100% verde, incluindo testes lineares novos).
2. `rtk tsc` (`tsc --noEmit` sem erros).
3. `rtk lint` (ESLint STE-DEV 3.4.1 ativo — zero erro, zero bypass não aprovado).
4. Conferência de linhas dos arquivos alterados e revisão `git diff` contra `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `ste-exception`.

### Conformidade LGPD (Pré-Produção)
- O envio de `name`, `cpfCnpj`, `email` e `phone` do consumidor final ao Asaas ocorre **em nome do Integrador** (controlador dos dados do seu cliente final).
- Antes do uso em produção com clientes reais, atualizar os rascunhos jurídicos `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` registrando explicitamente o papel da Khroma na integração técnica com a conta Asaas própria do Integrador e a política de retenção de `Charge.totalAmount`/`AuditLog` para salvaguarda e auditoria.
- Atualizar também `docs/ste-dev.md` (§3.2 RLS e §3.4 SB) ao concluir a Fatia 1.

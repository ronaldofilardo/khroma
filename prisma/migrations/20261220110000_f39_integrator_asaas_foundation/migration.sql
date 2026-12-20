-- Fatia 1 (F39): Fundação de cobrança via conta Asaas própria do integrador
-- Migration aditiva: enums, novas tabelas, colunas opcionais em charges/closing_report_lines/asaas_events,
-- índices, RLS com checagem de users.role e blindagem das policies do GESTOR.

-- 1. Enums
ALTER TYPE "charge_channel" ADD VALUE IF NOT EXISTS 'INTEGRADOR_ASAAS';

CREATE TYPE "charge_settlement_source" AS ENUM (
  'ASAAS_WEBHOOK',
  'ASAAS_SYNC',
  'MANUAL'
);

CREATE TYPE "integrator_asaas_environment" AS ENUM (
  'PRODUCTION',
  'SANDBOX'
);

CREATE TYPE "integrator_asaas_status" AS ENUM (
  'CONNECTED',
  'INVALID_KEY',
  'ACCOUNT_PENDING',
  'WEBHOOK_ERROR',
  'DISCONNECTED'
);

-- 2. Novas tabelas
CREATE TABLE "integrator_asaas_accounts" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "environment" "integrator_asaas_environment" NOT NULL DEFAULT 'PRODUCTION',
  "api_key_encrypted" TEXT,
  "api_key_last4" VARCHAR(4),
  "webhook_slug" VARCHAR(64) NOT NULL,
  "webhook_id" VARCHAR(80),
  "webhook_token_encrypted" TEXT,
  "status" "integrator_asaas_status" NOT NULL DEFAULT 'DISCONNECTED',
  "last_validated_at" TIMESTAMPTZ(3),
  "last_test_charge_id" VARCHAR(80),
  "last_test_confirmed_at" TIMESTAMPTZ(3),
  "last_sync_at" TIMESTAMPTZ(3),
  "last_error" VARCHAR(300),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,
  "deleted_at" TIMESTAMPTZ(3),

  CONSTRAINT "integrator_asaas_accounts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "integrator_asaas_accounts_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "integrator_asaas_accounts_organization_id_key" ON "integrator_asaas_accounts"("organization_id");
CREATE UNIQUE INDEX "integrator_asaas_accounts_webhook_slug_key" ON "integrator_asaas_accounts"("webhook_slug");
CREATE INDEX "integrator_asaas_accounts_status_idx" ON "integrator_asaas_accounts"("status");
CREATE INDEX "integrator_asaas_accounts_deleted_at_idx" ON "integrator_asaas_accounts"("deleted_at");

CREATE TABLE "integrator_asaas_customers" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "asaas_account_id" UUID NOT NULL,
  "consumer_account_id" UUID NOT NULL,
  "asaas_customer_id" VARCHAR(80) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "integrator_asaas_customers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "integrator_asaas_customers_asaas_account_id_fkey"
    FOREIGN KEY ("asaas_account_id") REFERENCES "integrator_asaas_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "integrator_asaas_customers_consumer_account_id_fkey"
    FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "integrator_asaas_customers_asaas_account_id_consumer_account_id_key"
  ON "integrator_asaas_customers"("asaas_account_id", "consumer_account_id");
CREATE INDEX "integrator_asaas_customers_organization_id_idx"
  ON "integrator_asaas_customers"("organization_id");

-- 3. Campos aditivos em tabelas existentes
ALTER TABLE "charges"
  ADD COLUMN "asaas_invoice_url" VARCHAR(500),
  ADD COLUMN "installment_number" INTEGER,
  ADD COLUMN "total_installments" INTEGER,
  ADD COLUMN "installment_label" VARCHAR(200),
  ADD COLUMN "settlement_source" "charge_settlement_source",
  ADD COLUMN "manual_payment_method" VARCHAR(40),
  ADD COLUMN "last_synced_at" TIMESTAMPTZ(3),
  ADD COLUMN "is_sandbox" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "charges_organization_id_channel_status_idx"
  ON "charges"("organization_id", "channel", "status");

ALTER TABLE "closing_report_lines"
  ADD COLUMN "fee_charge_paid_at" TIMESTAMPTZ(3),
  ADD COLUMN "installment_label" VARCHAR(200);

ALTER TABLE "asaas_events"
  ADD COLUMN "organization_id" UUID,
  ADD COLUMN "environment" VARCHAR(20);

-- 4. RLS nas novas tabelas (verifica users.role devido ao scopeFromRole)
ALTER TABLE "integrator_asaas_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrator_asaas_accounts" FORCE ROW LEVEL SECURITY;

CREATE POLICY "integrator_asaas_accounts_tenant_all" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'INTEGRADOR'
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'INTEGRADOR'
    )
  );

CREATE POLICY "integrator_asaas_accounts_gestor_portfolio" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'GESTOR'
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'GESTOR'
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "integrator_asaas_accounts_suporte_all" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'SUPORTE'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'SUPORTE'
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'SUPORTE'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'SUPORTE'
    )
  );

CREATE POLICY "integrator_asaas_accounts_system_all" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

ALTER TABLE "integrator_asaas_customers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrator_asaas_customers" FORCE ROW LEVEL SECURITY;

CREATE POLICY "integrator_asaas_customers_tenant_all" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'INTEGRADOR'
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'INTEGRADOR'
    )
  );

CREATE POLICY "integrator_asaas_customers_suporte_all" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'SUPORTE'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'SUPORTE'
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'SUPORTE'
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
        AND u."role" = 'SUPORTE'
    )
  );

CREATE POLICY "integrator_asaas_customers_system_all" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- 5. Blindagem da policy de auditoria do GESTOR (as policies de charges/charge_items que
-- referenciam o novo valor de enum 'INTEGRADOR_ASAAS' rodam na migration seguinte, em outra transação — SQLSTATE 55P04).
DROP POLICY IF EXISTS "audit_logs_gestor_integrators_read" ON "audit_logs";
CREATE POLICY "audit_logs_gestor_integrators_read" ON "audit_logs"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "audit_logs"."action" NOT IN (
      'GENERATE_INTEGRADOR_ASAAS_CHARGE',
      'REGENERATE_INTEGRADOR_ASAAS_CHARGE',
      'MARK_INTEGRADOR_ASAAS_CHARGE_PAID',
      'MANUAL_PAY_INTEGRADOR_ASAAS_CHARGE',
      'REFUND_INTEGRADOR_ASAAS_CHARGE',
      'SYNC_INTEGRADOR_ASAAS_CHARGE',
      'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE'
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "audit_logs"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

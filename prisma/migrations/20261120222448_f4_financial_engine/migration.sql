-- CreateEnum
CREATE TYPE "charge_channel" AS ENUM ('ASAAS', 'OWN');

-- CreateEnum
CREATE TYPE "charge_status" AS ENUM ('EMITIDA', 'PAGA', 'VENCIDA', 'CANCELADA', 'ESTORNADA');

-- CreateEnum
CREATE TYPE "charge_item_type" AS ENUM ('SERVICO', 'FEE');

-- CreateEnum
CREATE TYPE "closing_report_status" AS ENUM ('GERADO', 'AGUARDANDO_PAGAMENTO', 'QUITADO', 'VENCIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "closing_line_type" AS ENUM ('LICENSE', 'FEE');

-- CreateEnum
CREATE TYPE "fee_entry_kind" AS ENUM ('APURADA', 'ESTORNO');

-- CreateEnum
CREATE TYPE "access_block_scope" AS ENUM ('CONTA', 'INTEGRADOR');

-- CreateTable
CREATE TABLE "charges" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "manager_id" UUID,
    "consumer_account_id" UUID NOT NULL,
    "period" CHAR(7) NOT NULL,
    "due_date" TIMESTAMPTZ(3) NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "channel" "charge_channel" NOT NULL,
    "status" "charge_status" NOT NULL DEFAULT 'EMITIDA',
    "asaas_charge_id" VARCHAR(80),
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "charges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charge_items" (
    "id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "type" "charge_item_type" NOT NULL,
    "contract_item_id" UUID,
    "product_id" UUID,
    "description" VARCHAR(200) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "charge_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "closing_reports" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "manager_id" UUID,
    "period" CHAR(7) NOT NULL,
    "due_date" TIMESTAMPTZ(3),
    "total_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "closing_report_status" NOT NULL DEFAULT 'GERADO',
    "asaas_charge_id" VARCHAR(80),
    "generated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "closing_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "closing_report_lines" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "type" "closing_line_type" NOT NULL,
    "contract_item_id" UUID,
    "product_id" UUID,
    "consumer_account_id" UUID,
    "charge_id" UUID,
    "description" VARCHAR(200) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "closing_report_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asaas_events" (
    "id" UUID NOT NULL,
    "event_id" VARCHAR(80) NOT NULL,
    "type" VARCHAR(80) NOT NULL,
    "payload_hash" VARCHAR(128) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(3),
    "outcome" VARCHAR(40),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asaas_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operational_fee_entries" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "kind" "fee_entry_kind" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "reason" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operational_fee_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_blocks" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "scope" "access_block_scope" NOT NULL,
    "consumer_account_id" UUID,
    "reason" VARCHAR(120) NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "access_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "charges_asaas_charge_id_key" ON "charges"("asaas_charge_id");

-- CreateIndex
CREATE INDEX "charges_organization_id_status_idx" ON "charges"("organization_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "charges_consumer_account_id_period_key" ON "charges"("consumer_account_id", "period");

-- CreateIndex
CREATE INDEX "charge_items_charge_id_idx" ON "charge_items"("charge_id");

-- CreateIndex
CREATE UNIQUE INDEX "closing_reports_asaas_charge_id_key" ON "closing_reports"("asaas_charge_id");

-- CreateIndex
CREATE INDEX "closing_reports_organization_id_status_idx" ON "closing_reports"("organization_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "closing_reports_organization_id_period_key" ON "closing_reports"("organization_id", "period");

-- CreateIndex
CREATE INDEX "closing_report_lines_report_id_idx" ON "closing_report_lines"("report_id");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_events_event_id_key" ON "asaas_events"("event_id");

-- CreateIndex
CREATE INDEX "asaas_events_received_at_idx" ON "asaas_events"("received_at");

-- CreateIndex
CREATE INDEX "operational_fee_entries_organization_id_created_at_idx" ON "operational_fee_entries"("organization_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "operational_fee_entries_charge_id_kind_key" ON "operational_fee_entries"("charge_id", "kind");

-- CreateIndex
CREATE INDEX "access_blocks_organization_id_ended_at_idx" ON "access_blocks"("organization_id", "ended_at");

-- CreateIndex
CREATE INDEX "access_blocks_consumer_account_id_ended_at_idx" ON "access_blocks"("consumer_account_id", "ended_at");

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_consumer_account_id_fkey" FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charge_items" ADD CONSTRAINT "charge_items_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "closing_report_lines" ADD CONSTRAINT "closing_report_lines_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "closing_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operational_fee_entries" ADD CONSTRAINT "operational_fee_entries_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- F4 RLS (R-24): motor financeiro. Três caminhos por tabela:
--   1. tenant — integrador lê/escreve as suas cobranças, relatórios e blocos;
--   2. global SUPORTE — oversight (página de faturamento);
--   3. SYSTEM — webhook Asaas e rotinas preguiçosas (bloqueio/liberação),
--      sem sessão de usuário (executeSystemTransaction).
-- audit_logs_append (WITH CHECK true) já cobre a escrita auditada do SYSTEM.
-- ---------------------------------------------------------------------------
ALTER TABLE "charges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "charges" FORCE ROW LEVEL SECURITY;
ALTER TABLE "charge_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "charge_items" FORCE ROW LEVEL SECURITY;
ALTER TABLE "closing_reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "closing_reports" FORCE ROW LEVEL SECURITY;
ALTER TABLE "closing_report_lines" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "closing_report_lines" FORCE ROW LEVEL SECURITY;
ALTER TABLE "asaas_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "asaas_events" FORCE ROW LEVEL SECURITY;
ALTER TABLE "operational_fee_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "operational_fee_entries" FORCE ROW LEVEL SECURITY;
ALTER TABLE "access_blocks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "access_blocks" FORCE ROW LEVEL SECURITY;

CREATE POLICY "charges_tenant_isolation" ON "charges"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "charges_support_global" ON "charges"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "charges_system_all" ON "charges"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "charge_items_tenant_isolation" ON "charge_items"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "charge_items_support_global" ON "charge_items"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "charge_items_system_all" ON "charge_items"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "closing_reports_tenant_isolation" ON "closing_reports"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "closing_reports_support_global" ON "closing_reports"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_reports_system_all" ON "closing_reports"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "closing_report_lines_tenant_isolation" ON "closing_report_lines"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "closing_report_lines_support_global" ON "closing_report_lines"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_report_lines_system_all" ON "closing_report_lines"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- asaas_events: somente o sistema (webhook) escreve; SUPORTE audita.
CREATE POLICY "asaas_events_system_all" ON "asaas_events"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "asaas_events_support_read" ON "asaas_events"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "operational_fee_entries_tenant_isolation" ON "operational_fee_entries"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "operational_fee_entries_support_global" ON "operational_fee_entries"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "operational_fee_entries_system_all" ON "operational_fee_entries"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "access_blocks_tenant_isolation" ON "access_blocks"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "access_blocks_support_global" ON "access_blocks"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "access_blocks_system_all" ON "access_blocks"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- delinquency_policies: o SYSTEM lê a política vigente para calibrar o
-- bloqueio do consumidor (block_after_days). Escrita continua só do SUPORTE.
ALTER POLICY "delinquency_policies_support" ON "delinquency_policies"
  USING (current_setting('app.current_scope', true) IN ('SUPORTE', 'SYSTEM'));

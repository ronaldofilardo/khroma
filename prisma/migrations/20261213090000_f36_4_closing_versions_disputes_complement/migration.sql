-- F36.4: fechamento emitido pelo SUPORTE, versões com corte, contestação por linha
-- e cobrança complementar das contestações confirmadas.

ALTER TYPE "closing_report_status" ADD VALUE IF NOT EXISTS 'SUBSTITUIDO';

ALTER TABLE "closing_reports"
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "cutoff_date" TIMESTAMPTZ(3),
  ADD COLUMN "superseded_by_id" UUID,
  ADD COLUMN "held_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;

DROP INDEX IF EXISTS "closing_reports_organization_id_period_key";

CREATE UNIQUE INDEX "closing_reports_organization_id_period_version_key"
  ON "closing_reports"("organization_id", "period", "version");

CREATE TYPE "closing_dispute_status" AS ENUM ('ABERTA', 'CONFIRMADA', 'CANCELADA');

CREATE TABLE "closing_complement_charges" (
  "id" UUID NOT NULL,
  "report_id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "due_date" TIMESTAMPTZ(3) NOT NULL,
  "asaas_charge_id" VARCHAR(80) NOT NULL,
  "created_by" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "closing_complement_charges_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "closing_complement_charges_asaas_charge_id_key"
  ON "closing_complement_charges"("asaas_charge_id");

CREATE INDEX "closing_complement_charges_report_id_idx"
  ON "closing_complement_charges"("report_id");

ALTER TABLE "closing_complement_charges"
  ADD CONSTRAINT "closing_complement_charges_report_id_fkey"
  FOREIGN KEY ("report_id") REFERENCES "closing_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "closing_report_disputes" (
  "id" UUID NOT NULL,
  "report_id" UUID NOT NULL,
  "line_id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "manager_id" UUID,
  "status" "closing_dispute_status" NOT NULL DEFAULT 'ABERTA',
  "reason" VARCHAR(500) NOT NULL,
  "resolution_note" VARCHAR(500),
  "opened_by" UUID,
  "opened_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_by" UUID,
  "resolved_at" TIMESTAMPTZ(3),
  "charged_at" TIMESTAMPTZ(3),
  "complement_charge_id" UUID,

  CONSTRAINT "closing_report_disputes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "closing_report_disputes_report_id_idx" ON "closing_report_disputes"("report_id");
CREATE INDEX "closing_report_disputes_line_id_idx" ON "closing_report_disputes"("line_id");
CREATE INDEX "closing_report_disputes_manager_id_status_idx" ON "closing_report_disputes"("manager_id", "status");

ALTER TABLE "closing_report_disputes"
  ADD CONSTRAINT "closing_report_disputes_report_id_fkey"
  FOREIGN KEY ("report_id") REFERENCES "closing_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "closing_report_disputes"
  ADD CONSTRAINT "closing_report_disputes_line_id_fkey"
  FOREIGN KEY ("line_id") REFERENCES "closing_report_lines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "closing_report_disputes"
  ADD CONSTRAINT "closing_report_disputes_complement_charge_id_fkey"
  FOREIGN KEY ("complement_charge_id") REFERENCES "closing_complement_charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

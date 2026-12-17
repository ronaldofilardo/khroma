-- Wave 1: Multi-SPE com prazo (24/36/48), NF/pagamento por linha de distribuição,
-- separação de juros/multa, linha informativa de 1ª licença, motivo estruturado
-- de contestação e tolerância padrão de 15 dias (Expand-only, R-10).

ALTER TABLE "product_participations"
  ADD COLUMN IF NOT EXISTS "company_id" UUID,
  ADD COLUMN IF NOT EXISTS "term_months" INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_participations_company_id_fkey'
  ) THEN
    ALTER TABLE "product_participations"
      ADD CONSTRAINT "product_participations_company_id_fkey"
      FOREIGN KEY ("company_id") REFERENCES "responsible_companies"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "product_participations_product_id_status_term_months_idx"
  ON "product_participations"("product_id", "status", "term_months");

ALTER TABLE "delinquency_policies"
  ALTER COLUMN "block_after_days" SET DEFAULT 15;

ALTER TABLE "charges"
  ADD COLUMN IF NOT EXISTS "interest_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "fine_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;

ALTER TABLE "closing_reports"
  ADD COLUMN IF NOT EXISTS "interest_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "fine_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;

ALTER TABLE "closing_report_lines"
  ADD COLUMN IF NOT EXISTS "informational" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "closing_report_disputes"
  ADD COLUMN IF NOT EXISTS "reason_code" VARCHAR(40) NOT NULL DEFAULT 'OUTRA';

ALTER TABLE "distribution_lines"
  ADD COLUMN IF NOT EXISTS "invoice_number" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "invoice_status" VARCHAR(30) NOT NULL DEFAULT 'AGUARDANDO_NF',
  ADD COLUMN IF NOT EXISTS "invoice_validated_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "paid_at" TIMESTAMPTZ(3);

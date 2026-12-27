-- Expand-only migration: DistributionInvoice (fonte única de verdade para NF de fornecedor/gestor)
-- e FK anulável invoice_id em distribution_lines.

CREATE TABLE "distribution_invoices" (
    "id" UUID NOT NULL,
    "period" CHAR(7) NOT NULL,
    "actor_company_id" UUID,
    "actor_org_id" UUID,
    "invoice_number" VARCHAR(80) NOT NULL,
    "invoice_amount" DECIMAL(12,2) NOT NULL,
    "validated_at" TIMESTAMPTZ(3),
    "validated_by" UUID,
    "submitted_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "distribution_invoices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "distribution_invoices_period_actor_company_id_invoice_numbe_key"
    ON "distribution_invoices"("period", "actor_company_id", "invoice_number");
CREATE INDEX "distribution_invoices_period_actor_org_id_idx"
    ON "distribution_invoices"("period", "actor_org_id");
CREATE INDEX "distribution_invoices_actor_company_id_idx"
    ON "distribution_invoices"("actor_company_id");

ALTER TABLE "distribution_lines" ADD COLUMN "invoice_id" UUID;
CREATE INDEX "distribution_lines_invoice_id_idx" ON "distribution_lines"("invoice_id");
ALTER TABLE "distribution_lines"
    ADD CONSTRAINT "distribution_lines_invoice_id_fkey"
    FOREIGN KEY ("invoice_id") REFERENCES "distribution_invoices"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS (R-24): SUPORTE/SYSTEM acesso total; GESTOR apenas na própria organização.
ALTER TABLE "distribution_invoices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "distribution_invoices" FORCE ROW LEVEL SECURITY;

CREATE POLICY "distribution_invoices_support_all" ON "distribution_invoices"
    FOR ALL
    USING (current_setting('app.current_scope', true) = 'SUPORTE')
    WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "distribution_invoices_system_all" ON "distribution_invoices"
    FOR ALL
    USING (current_setting('app.current_scope', true) = 'SYSTEM')
    WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "distribution_invoices_gestor_read" ON "distribution_invoices"
    FOR SELECT
    USING (
        current_setting('app.current_scope', true) = 'GESTOR'
        AND "actor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    );

CREATE POLICY "distribution_invoices_gestor_insert" ON "distribution_invoices"
    FOR INSERT
    WITH CHECK (
        current_setting('app.current_scope', true) = 'GESTOR'
        AND "actor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND "validated_at" IS NULL
    );

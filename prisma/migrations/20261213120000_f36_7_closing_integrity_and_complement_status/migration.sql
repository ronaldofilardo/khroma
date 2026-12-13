-- F36.7: Status/quitação em cobranças complementares, restrição RLS de escrita do integrador e integridade referencial/checks (S2-01, S4-01).
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- 1. Status e data de pagamento em closing_complement_charges (S1-03)
ALTER TABLE "closing_complement_charges"
  ADD COLUMN IF NOT EXISTS "status" "closing_report_status" NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
  ADD COLUMN IF NOT EXISTS "paid_at" TIMESTAMPTZ(3);

CREATE INDEX IF NOT EXISTS "closing_complement_charges_status_due_idx"
  ON "closing_complement_charges"("status", "due_date");

-- 2. Restringir policy do INTEGRADOR em closing_reports e closing_report_lines apenas para SELECT (S2-01)
DROP POLICY IF EXISTS "closing_reports_tenant_isolation" ON "closing_reports";
CREATE POLICY "closing_reports_integrator_read" ON "closing_reports"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "closing_report_lines_tenant_isolation" ON "closing_report_lines";
CREATE POLICY "closing_report_lines_integrator_read" ON "closing_report_lines"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- 3. Integridade referencial e CHECK constraints faltantes da F36.4 (S4-01)
CREATE INDEX IF NOT EXISTS "closing_reports_superseded_by_id_idx"
  ON "closing_reports"("superseded_by_id");

ALTER TABLE "closing_reports"
  ADD CONSTRAINT "closing_reports_superseded_by_id_fkey"
  FOREIGN KEY ("superseded_by_id") REFERENCES "closing_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "closing_reports"
  ADD CONSTRAINT "closing_reports_held_amount_bounds"
  CHECK ("held_amount" >= 0 AND "held_amount" <= "total_amount");

ALTER TABLE "closing_complement_charges"
  ADD CONSTRAINT "closing_complement_charges_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "closing_complement_charges"
  ADD CONSTRAINT "closing_complement_charges_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "closing_report_disputes"
  ADD CONSTRAINT "closing_report_disputes_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "closing_report_disputes"
  ADD CONSTRAINT "closing_report_disputes_manager_id_fkey"
  FOREIGN KEY ("manager_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS "closing_report_disputes_one_open_per_line_idx"
  ON "closing_report_disputes"("line_id")
  WHERE "status" = 'ABERTA';

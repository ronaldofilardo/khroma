-- F36.6: RLS completo para tabelas do fechamento, prova forte de aceite e leitura de audit_logs por gestor/integrador.
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- 1. Prova forte de aceite em legal_acceptances
ALTER TABLE "legal_acceptances"
  ADD COLUMN IF NOT EXISTS "session_id" UUID,
  ADD COLUMN IF NOT EXISTS "content_sha256" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "proof_hmac" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "ip_source" VARCHAR(32);

-- 2. RLS para support_deadline_configs
ALTER TABLE "support_deadline_configs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "support_deadline_configs" FORCE ROW LEVEL SECURITY;

CREATE POLICY "support_deadline_configs_support_all" ON "support_deadline_configs"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "support_deadline_configs_partners_read" ON "support_deadline_configs"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) IN ('GESTOR', 'INTEGRADOR'));

CREATE POLICY "support_deadline_configs_system_all" ON "support_deadline_configs"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- 3. RLS para closing_complement_charges
ALTER TABLE "closing_complement_charges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "closing_complement_charges" FORCE ROW LEVEL SECURITY;

CREATE POLICY "closing_complement_charges_support_all" ON "closing_complement_charges"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_complement_charges_system_all" ON "closing_complement_charges"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "closing_complement_charges_integrator_read" ON "closing_complement_charges"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "closing_complement_charges_gestor_read" ON "closing_complement_charges"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_complement_charges"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 4. RLS para closing_report_disputes
ALTER TABLE "closing_report_disputes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "closing_report_disputes" FORCE ROW LEVEL SECURITY;

CREATE POLICY "closing_report_disputes_support_all" ON "closing_report_disputes"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_report_disputes_system_all" ON "closing_report_disputes"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "closing_report_disputes_integrator_read" ON "closing_report_disputes"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "closing_report_disputes_integrator_insert" ON "closing_report_disputes"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "closing_report_disputes_gestor_read" ON "closing_report_disputes"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "closing_report_disputes_gestor_update" ON "closing_report_disputes"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- 5. Policies faltantes em closing_reports e closing_report_lines (SUPORTE escreve, GESTOR lê carteira)
CREATE POLICY "closing_reports_support_insert" ON "closing_reports"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_reports_support_update" ON "closing_reports"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_reports_gestor_read" ON "closing_reports"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_reports"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "closing_report_lines_support_insert" ON "closing_report_lines"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_report_lines_support_update" ON "closing_report_lines"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "closing_report_lines_gestor_read" ON "closing_report_lines"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_report_lines"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 6. Leitura de histórico de alterações (audit_logs) pelo GESTOR (carteira) e INTEGRADOR (própria org)
CREATE POLICY "audit_logs_gestor_integrators_read" ON "audit_logs"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "audit_logs"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "audit_logs_integrator_read" ON "audit_logs"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

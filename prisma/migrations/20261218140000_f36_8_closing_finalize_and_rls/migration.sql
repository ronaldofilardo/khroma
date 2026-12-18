-- F36.8: Aceite/finalização do integrador, status AGUARDANDO_RESOLUCAO, retirada de contestação e RLS ao vivo de gestor.
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- 1. Novo status para fechamento retido 100% em contestações abertas (G3) e carimbo de aceite (Slice 3)
ALTER TYPE "closing_report_status" ADD VALUE IF NOT EXISTS 'AGUARDANDO_RESOLUCAO';

ALTER TABLE "closing_reports"
  ADD COLUMN IF NOT EXISTS "accepted_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "accepted_by" UUID;

-- 2. Corrigir RLS do GESTOR em closing_report_disputes usando organizations.manager_id ao vivo (f36_6)
DROP POLICY IF EXISTS "closing_report_disputes_gestor_read" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_gestor_read" ON "closing_report_disputes"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_report_disputes"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "closing_report_disputes_gestor_update" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_gestor_update" ON "closing_report_disputes"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_report_disputes"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_report_disputes"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 3. Policy UPDATE estreita + trigger de imutabilidade para finalização pelo INTEGRADOR em closing_reports
CREATE OR REPLACE FUNCTION guard_closing_report_integrator_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('app.current_scope', true) = 'INTEGRADOR' THEN
    IF OLD."status"::text <> 'GERADO' THEN
      RAISE EXCEPTION 'Integrador só pode finalizar fechamento em status GERADO.';
    END IF;
    IF NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."manager_id" IS DISTINCT FROM OLD."manager_id"
       OR NEW."period" IS DISTINCT FROM OLD."period"
       OR NEW."version" IS DISTINCT FROM OLD."version"
       OR NEW."total_amount" IS DISTINCT FROM OLD."total_amount"
       OR NEW."superseded_by_id" IS DISTINCT FROM OLD."superseded_by_id"
       OR NEW."generated_at" IS DISTINCT FROM OLD."generated_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."interest_amount" IS DISTINCT FROM OLD."interest_amount"
       OR NEW."fine_amount" IS DISTINCT FROM OLD."fine_amount" THEN
      RAISE EXCEPTION 'Integrador não pode alterar campos protegidos do fechamento.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "trg_guard_closing_report_integrator_update" ON "closing_reports";
CREATE TRIGGER "trg_guard_closing_report_integrator_update"
  BEFORE UPDATE ON "closing_reports"
  FOR EACH ROW
  EXECUTE FUNCTION guard_closing_report_integrator_update();

DROP POLICY IF EXISTS "closing_reports_integrator_finalize" ON "closing_reports";
CREATE POLICY "closing_reports_integrator_finalize" ON "closing_reports"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "status"::text = 'GERADO'
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "status"::text IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_RESOLUCAO', 'QUITADO')
  );

-- 4. Policy DELETE para o INTEGRADOR retirar contestação aberta enquanto fechamento estiver GERADO (G14)
DROP POLICY IF EXISTS "closing_report_disputes_integrator_delete" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_integrator_delete" ON "closing_report_disputes"
  AS PERMISSIVE FOR DELETE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "status" = 'ABERTA'
    AND EXISTS (
      SELECT 1 FROM "closing_reports" r
      WHERE r."id" = "closing_report_disputes"."report_id"
        AND r."status"::text = 'GERADO'
    )
  );

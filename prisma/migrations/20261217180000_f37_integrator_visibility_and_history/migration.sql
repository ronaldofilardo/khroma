-- F37: Índices para histórico do integrador e RLS de access_blocks para carteira do GESTOR.

-- 1. Índices de consulta histórica por integrador.
CREATE INDEX IF NOT EXISTS "equipment_movements_from_org_id_idx" ON "equipment_movements"("from_org_id");
CREATE INDEX IF NOT EXISTS "equipment_movements_to_org_id_idx" ON "equipment_movements"("to_org_id");
CREATE INDEX IF NOT EXISTS "closing_report_disputes_organization_id_idx" ON "closing_report_disputes"("organization_id");
CREATE INDEX IF NOT EXISTS "closing_complement_charges_organization_id_idx" ON "closing_complement_charges"("organization_id");

-- 2. Permite ao GESTOR consultar bloqueios de acesso dos integradores da sua carteira.
CREATE POLICY "access_blocks_gestor_portfolio" ON "access_blocks"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "access_blocks"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

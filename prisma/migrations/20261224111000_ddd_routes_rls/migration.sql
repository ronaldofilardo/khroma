-- Fatia 1 (Spec Perfis P0): RLS em ddd_routes.
-- Inclui política de leitura para SYSTEM (ingestão pública de leads em lead-ingestion-service.ts).

ALTER TABLE "ddd_routes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ddd_routes" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ddd_routes_support_all" ON "ddd_routes";
CREATE POLICY "ddd_routes_support_all" ON "ddd_routes"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "ddd_routes_system_read" ON "ddd_routes";
CREATE POLICY "ddd_routes_system_read" ON "ddd_routes"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SYSTEM');

DROP POLICY IF EXISTS "ddd_routes_partner_read" ON "ddd_routes";
CREATE POLICY "ddd_routes_partner_read" ON "ddd_routes"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) IN ('GESTOR', 'INTEGRADOR')
    AND "responsible_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

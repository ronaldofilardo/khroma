-- F38: Políticas RLS para as 6 tabelas de geolocalização de equipamentos.
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).
-- Segurança física: GESTOR enxerga somente installation_locations; ZERO policies em
-- location_subdivisions, installation_points, location_checkins e location_checkin_items.

-- 1. geolocation_policy_configs
ALTER TABLE "geolocation_policy_configs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "geolocation_policy_configs" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "geolocation_policy_configs_suporte_all" ON "geolocation_policy_configs";
CREATE POLICY "geolocation_policy_configs_suporte_all" ON "geolocation_policy_configs"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "geolocation_policy_configs_read" ON "geolocation_policy_configs";
CREATE POLICY "geolocation_policy_configs_read" ON "geolocation_policy_configs"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM'));

-- 2. installation_locations
ALTER TABLE "installation_locations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "installation_locations" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "installation_locations_suporte_all" ON "installation_locations";
CREATE POLICY "installation_locations_suporte_all" ON "installation_locations"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "installation_locations_system_read" ON "installation_locations";
CREATE POLICY "installation_locations_system_read" ON "installation_locations"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SYSTEM');

DROP POLICY IF EXISTS "installation_locations_integrator_all" ON "installation_locations";
CREATE POLICY "installation_locations_integrator_all" ON "installation_locations"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

DROP POLICY IF EXISTS "installation_locations_gestor_portfolio_read" ON "installation_locations";
CREATE POLICY "installation_locations_gestor_portfolio_read" ON "installation_locations"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "installation_locations"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 3. location_subdivisions (sem policy para GESTOR)
ALTER TABLE "location_subdivisions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "location_subdivisions" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "location_subdivisions_suporte_all" ON "location_subdivisions";
CREATE POLICY "location_subdivisions_suporte_all" ON "location_subdivisions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "location_subdivisions_integrator_all" ON "location_subdivisions";
CREATE POLICY "location_subdivisions_integrator_all" ON "location_subdivisions"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- 4. installation_points (sem policy para GESTOR)
ALTER TABLE "installation_points" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "installation_points" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "installation_points_suporte_all" ON "installation_points";
CREATE POLICY "installation_points_suporte_all" ON "installation_points"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "installation_points_integrator_all" ON "installation_points";
CREATE POLICY "installation_points_integrator_all" ON "installation_points"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- 5. location_checkins (sem policy para GESTOR)
ALTER TABLE "location_checkins" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "location_checkins" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "location_checkins_suporte_all" ON "location_checkins";
CREATE POLICY "location_checkins_suporte_all" ON "location_checkins"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "location_checkins_integrator_all" ON "location_checkins";
CREATE POLICY "location_checkins_integrator_all" ON "location_checkins"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- 6. location_checkin_items (sem policy para GESTOR)
ALTER TABLE "location_checkin_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "location_checkin_items" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "location_checkin_items_suporte_all" ON "location_checkin_items";
CREATE POLICY "location_checkin_items_suporte_all" ON "location_checkin_items"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "location_checkin_items_integrator_all" ON "location_checkin_items";
CREATE POLICY "location_checkin_items_integrator_all" ON "location_checkin_items"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

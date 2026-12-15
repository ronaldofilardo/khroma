-- Corrige RLS de comodato_charges e comodato_installments (INSERT pelo INTEGRADOR e UPDATE pelo GESTOR)
CREATE POLICY "comodato_charges_integrator_insert" ON "comodato_charges"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "comodato_charges_gestor_update" ON "comodato_charges"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "comodato_installments_integrator_insert" ON "comodato_installments"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "comodato_installments_gestor_update" ON "comodato_installments"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- RLS (R-24) para comodato_charge_inventories
ALTER TABLE "comodato_charge_inventories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_charge_inventories" FORCE ROW LEVEL SECURITY;

CREATE POLICY "comodato_charge_inventories_support_all" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_charge_inventories_system_all" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_charge_inventories_tenant_select" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND (
          cc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
          OR (
            current_setting('app.current_scope', true) = 'GESTOR'
            AND cc."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
          )
        )
    )
  );

CREATE POLICY "comodato_charge_inventories_gestor_write" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

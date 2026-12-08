-- Fatia 1: RLS em equipment_requests, leitura segura de equipment_batches para
-- GESTOR/INTEGRADOR e policies de escrita em contract_items para SYSTEM/GESTOR.

-- 1. RLS na tabela equipment_requests
ALTER TABLE "equipment_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_requests" FORCE ROW LEVEL SECURITY;

CREATE POLICY equipment_requests_support_all
  ON "equipment_requests"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY equipment_requests_system_all
  ON "equipment_requests"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY equipment_requests_requester_access
  ON "equipment_requests"
  AS PERMISSIVE FOR ALL
  USING (requester_org_id::text = current_setting('app.current_organization_id', true))
  WITH CHECK (requester_org_id::text = current_setting('app.current_organization_id', true));

CREATE POLICY equipment_requests_target_select
  ON "equipment_requests"
  AS PERMISSIVE FOR SELECT
  USING (target_org_id::text = current_setting('app.current_organization_id', true));

CREATE POLICY equipment_requests_target_update
  ON "equipment_requests"
  AS PERMISSIVE FOR UPDATE
  USING (target_org_id::text = current_setting('app.current_organization_id', true))
  WITH CHECK (target_org_id::text = current_setting('app.current_organization_id', true));

-- 2. Leitura segura de equipment_batches para GESTOR e INTEGRADOR
CREATE POLICY equipment_batches_gestor_read
  ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1
      FROM "equipment_inventories" ei
      WHERE ei.batch_id = "equipment_batches".id
        AND ei.distributor_org_id::text = current_setting('app.current_organization_id', true)
    )
  );

CREATE POLICY equipment_batches_integrator_read
  ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1
      FROM "equipment_inventories" ei
      WHERE ei.batch_id = "equipment_batches".id
        AND ei.assigned_org_id::text = current_setting('app.current_organization_id', true)
    )
  );

-- 3. Policies de escrita em contract_items para SYSTEM e carteira do GESTOR
CREATE POLICY contract_items_system_all
  ON "contract_items"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY contract_items_gestor_portfolio_update
  ON "contract_items"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1
      FROM "organizations" o
      WHERE o.id = "contract_items".organization_id
        AND o.manager_id::text = current_setting('app.current_organization_id', true)
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1
      FROM "organizations" o
      WHERE o.id = "contract_items".organization_id
        AND o.manager_id::text = current_setting('app.current_organization_id', true)
    )
  );

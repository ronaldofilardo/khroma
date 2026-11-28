-- Políticas RLS para o escopo GESTOR acompanhar sua carteira de integradores e consumidores (Fatia 1)

-- 1. Permite ao GESTOR consultar os consumidores finais cadastrados por seus integradores
CREATE POLICY "consumer_accounts_gestor_portfolio" ON "consumer_accounts"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "consumer_accounts"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 2. Permite ao GESTOR consultar os contratos dos consumidores da sua rede de integradores
CREATE POLICY "contract_items_gestor_portfolio" ON "contract_items"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "contract_items"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 3. Permite ao GESTOR consultar as cobranças e faturas dos clientes da sua carteira
CREATE POLICY "charges_gestor_portfolio" ON "charges"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "charges"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 4. Permite ao GESTOR consultar os itens das cobranças da sua carteira
CREATE POLICY "charge_items_gestor_portfolio" ON "charge_items"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "charge_items"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 5. Permite ao GESTOR rastrear equipamentos atribuídos aos integradores da sua carteira
CREATE POLICY "equipment_inventories_gestor_integrator_portfolio" ON "equipment_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "equipment_inventories"."assigned_org_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

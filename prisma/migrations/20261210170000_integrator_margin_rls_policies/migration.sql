-- F36: RLS policies para integrator_margin_configs e integrator_margin_service_items
-- Caminho 3 (Integrador) + Caminho 4 (Suporte read-only) + negação para GESTOR/CONSUMIDOR/SYSTEM

-- RLS para integrator_margin_configs
ALTER TABLE "integrator_margin_configs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrator_margin_configs" FORCE ROW LEVEL SECURITY;

-- Integrador dono vê suas configs de margem (caminho 3)
CREATE POLICY "integrator_margin_configs_integrator_select" ON "integrator_margin_configs"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- Integrador dono cria suas configs de margem
CREATE POLICY "integrator_margin_configs_integrator_insert" ON "integrator_margin_configs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- Integrador dono atualiza suas configs de margem
CREATE POLICY "integrator_margin_configs_integrator_update" ON "integrator_margin_configs"
  AS PERMISSIVE FOR UPDATE
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- SUPORTE tem acesso global (caminho 4) — apenas leitura para auditoria
CREATE POLICY "integrator_margin_configs_support_select" ON "integrator_margin_configs"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- GESTOR e CONSUMIDOR: NENHUM ACESSO (não há policy = negação silenciosa)
-- SYSTEM: NENHUM ACESSO (não é escopo de negócio)

-- RLS para integrator_margin_service_items
ALTER TABLE "integrator_margin_service_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrator_margin_service_items" FORCE ROW LEVEL SECURITY;

-- Integrador dono vê itens das suas configs de margem
CREATE POLICY "integrator_margin_service_items_integrator_select" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "integrator_margin_configs" imc
      WHERE imc."id" = "integrator_margin_service_items"."margin_config_id"
        AND imc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND current_setting('app.current_scope', true) = 'INTEGRADOR'
    )
  );

-- Integrador dono cria itens nas suas configs de margem
CREATE POLICY "integrator_margin_service_items_integrator_insert" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "integrator_margin_configs" imc
      WHERE imc."id" = "integrator_margin_service_items"."margin_config_id"
        AND imc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND current_setting('app.current_scope', true) = 'INTEGRADOR'
    )
  );

-- Integrador dono atualiza itens das suas configs de margem
CREATE POLICY "integrator_margin_service_items_integrator_update" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM "integrator_margin_configs" imc
      WHERE imc."id" = "integrator_margin_service_items"."margin_config_id"
        AND imc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND current_setting('app.current_scope', true) = 'INTEGRADOR'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "integrator_margin_configs" imc
      WHERE imc."id" = "integrator_margin_service_items"."margin_config_id"
        AND imc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND current_setting('app.current_scope', true) = 'INTEGRADOR'
    )
  );

-- SUPORTE tem acesso global (caminho 4) — apenas leitura para auditoria
CREATE POLICY "integrator_margin_service_items_support_select" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- GESTOR e CONSUMIDOR: NENHUM ACESSO (não há policy = negação silenciosa)
-- SYSTEM: NENHUM ACESSO (não é escopo de negócio)
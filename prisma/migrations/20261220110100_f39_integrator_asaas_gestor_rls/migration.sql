-- Fatia 1 (F39) — Parte 2: blindagem das policies do GESTOR em charges e charge_items.
-- Separada da migration anterior porque o PostgreSQL proíbe referenciar um novo valor de enum
-- ('INTEGRADOR_ASAAS') na mesma transação do ALTER TYPE ... ADD VALUE (SQLSTATE 55P04).

DROP POLICY IF EXISTS "charges_gestor_portfolio" ON "charges";
CREATE POLICY "charges_gestor_portfolio" ON "charges"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "charges"."channel" <> 'INTEGRADOR_ASAAS'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "charges"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "charge_items_gestor_portfolio" ON "charge_items";
CREATE POLICY "charge_items_gestor_portfolio" ON "charge_items"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "charges" c
      WHERE c."id" = "charge_items"."charge_id"
        AND c."channel" <> 'INTEGRADOR_ASAAS'
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "charge_items"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

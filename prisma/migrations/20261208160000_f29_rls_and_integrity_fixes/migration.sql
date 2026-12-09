-- Fatia 1A: RLS para integrador ler manager, SUPORTE atualizar ativacao e FKs de equipamento.

-- 1. Integrador le a organizacao do proprio manager sem recursao RLS.
CREATE POLICY "organizations_integrator_read_manager" ON "organizations"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "id" = NULLIF(current_setting('app.current_manager_id', true), '')::uuid
  );

-- 2. Policies de UPDATE para SUPORTE em charges, contract_items e access_blocks.
CREATE POLICY "charges_support_update" ON "charges"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "contract_items_support_update" ON "contract_items"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "access_blocks_support_update" ON "access_blocks"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

-- 3. FK de equipment_movements.request_id com limpeza defensiva de orfaos.
UPDATE "equipment_movements" em
SET "request_id" = NULL
WHERE "request_id" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "equipment_requests" er WHERE er."id" = em."request_id");

ALTER TABLE "equipment_movements"
  ADD CONSTRAINT "equipment_movements_request_id_fkey"
  FOREIGN KEY ("request_id") REFERENCES "equipment_requests"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- 4. Alinha FKs de equipment_inventories para ON DELETE RESTRICT (compativel com CHECK f26).
ALTER TABLE "equipment_inventories"
  DROP CONSTRAINT IF EXISTS "equipment_inventories_assigned_org_id_fkey",
  DROP CONSTRAINT IF EXISTS "equipment_inventories_distributor_org_id_fkey",
  DROP CONSTRAINT IF EXISTS "equipment_inventories_current_consumer_account_id_fkey";

ALTER TABLE "equipment_inventories"
  ADD CONSTRAINT "equipment_inventories_assigned_org_id_fkey"
  FOREIGN KEY ("assigned_org_id") REFERENCES "organizations"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "equipment_inventories"
  ADD CONSTRAINT "equipment_inventories_distributor_org_id_fkey"
  FOREIGN KEY ("distributor_org_id") REFERENCES "organizations"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "equipment_inventories"
  ADD CONSTRAINT "equipment_inventories_current_consumer_account_id_fkey"
  FOREIGN KEY ("current_consumer_account_id") REFERENCES "consumer_accounts"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

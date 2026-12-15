-- Unificação 1ª licença + 1ª parcela do comodato (Expand, R-10/R-24)
ALTER TYPE "charge_item_type" ADD VALUE IF NOT EXISTS 'COMODATO';

ALTER TABLE "charge_items"
  ADD COLUMN IF NOT EXISTS "comodato_installment_id" UUID;

ALTER TABLE "charge_items"
  ADD CONSTRAINT "charge_items_comodato_installment_id_fkey"
  FOREIGN KEY ("comodato_installment_id") REFERENCES "comodato_installments"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "charge_items_comodato_installment_id_idx"
  ON "charge_items"("comodato_installment_id");

ALTER TABLE "comodato_charges"
  ADD COLUMN IF NOT EXISTS "consumer_account_id" UUID,
  ADD COLUMN IF NOT EXISTS "contract_item_id" UUID,
  ADD COLUMN IF NOT EXISTS "activation_charge_id" UUID;

ALTER TABLE "comodato_charges"
  ADD CONSTRAINT "comodato_charges_consumer_account_id_fkey"
  FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "comodato_charges"
  ADD CONSTRAINT "comodato_charges_contract_item_id_fkey"
  FOREIGN KEY ("contract_item_id") REFERENCES "contract_items"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "comodato_charges"
  ADD CONSTRAINT "comodato_charges_activation_charge_id_fkey"
  FOREIGN KEY ("activation_charge_id") REFERENCES "charges"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "comodato_charges_consumer_account_id_idx"
  ON "comodato_charges"("consumer_account_id");

CREATE INDEX IF NOT EXISTS "comodato_charges_contract_item_id_idx"
  ON "comodato_charges"("contract_item_id");

CREATE INDEX IF NOT EXISTS "comodato_charges_activation_charge_id_idx"
  ON "comodato_charges"("activation_charge_id");

-- RLS: permite ao INTEGRADOR registrar e atualizar vínculos S/N do próprio comodato na ativação
CREATE POLICY "comodato_charge_inventories_integrator_insert" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "comodato_charge_inventories_integrator_update" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

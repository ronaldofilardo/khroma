-- F32: NF de fornecedor em lotes + quantidade em charge_items + vínculo explícito charge_item_contract_items
BEGIN;

-- 1. EquipmentBatch: coluna opcional supplier_invoice_number + índice
ALTER TABLE "equipment_batches"
  ADD COLUMN "supplier_invoice_number" VARCHAR(100);

CREATE INDEX "equipment_batches_supplier_invoice_number_idx"
  ON "equipment_batches"("supplier_invoice_number");

-- 2. ChargeItem: coluna quantity (default 1 para registros históricos)
ALTER TABLE "charge_items"
  ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1;

-- 3. Tabela de vínculo explícito ChargeItem <-> ContractItem
CREATE TABLE "charge_item_contract_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "charge_item_id" UUID NOT NULL,
  "contract_item_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "charge_item_contract_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "charge_item_contract_items_charge_item_id_contract_item_id_key"
  ON "charge_item_contract_items"("charge_item_id", "contract_item_id");

CREATE INDEX "charge_item_contract_items_organization_id_idx"
  ON "charge_item_contract_items"("organization_id");

CREATE INDEX "charge_item_contract_items_contract_item_id_idx"
  ON "charge_item_contract_items"("contract_item_id");

ALTER TABLE "charge_item_contract_items"
  ADD CONSTRAINT "charge_item_contract_items_charge_item_id_fkey"
  FOREIGN KEY ("charge_item_id") REFERENCES "charge_items"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "charge_item_contract_items"
  ADD CONSTRAINT "charge_item_contract_items_contract_item_id_fkey"
  FOREIGN KEY ("contract_item_id") REFERENCES "contract_items"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. Backfill dos vínculos históricos onde contract_item_id já estava preenchido
INSERT INTO "charge_item_contract_items" ("organization_id", "charge_item_id", "contract_item_id")
SELECT ci."organization_id", charge_item."id", ci."id"
FROM "charge_items" AS charge_item
JOIN "contract_items" AS ci
  ON ci."id" = charge_item."contract_item_id"
  AND ci."organization_id" = charge_item."organization_id"
ON CONFLICT ("charge_item_id", "contract_item_id") DO NOTHING;

-- 5. RLS (R-24) espelhando charge_items
ALTER TABLE "charge_item_contract_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "charge_item_contract_items" FORCE ROW LEVEL SECURITY;

CREATE POLICY "charge_item_contract_items_tenant_isolation" ON "charge_item_contract_items"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "charge_item_contract_items_support_global" ON "charge_item_contract_items"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "charge_item_contract_items_system_all" ON "charge_item_contract_items"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "charge_item_contract_items_gestor_portfolio" ON "charge_item_contract_items"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "charge_item_contract_items"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

COMMIT;

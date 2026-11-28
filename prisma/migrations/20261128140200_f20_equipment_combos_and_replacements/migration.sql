CREATE TABLE "equipment_combos" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "consumer_account_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "deleted_at" TIMESTAMPTZ(3),
  CONSTRAINT "equipment_combos_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "equipment_combos_consumer_account_id_fkey"
    FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

ALTER TABLE "contract_items"
  ADD COLUMN "equipment_combo_id" UUID,
  ADD COLUMN "replaced_by_item_id" UUID;

ALTER TABLE "contract_items"
  ADD CONSTRAINT "contract_items_equipment_combo_id_fkey"
    FOREIGN KEY ("equipment_combo_id") REFERENCES "equipment_combos"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "contract_items_replaced_by_item_id_fkey"
    FOREIGN KEY ("replaced_by_item_id") REFERENCES "contract_items"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "contract_items_replaced_by_item_id_key"
  ON "contract_items"("replaced_by_item_id");
CREATE INDEX "contract_items_equipment_combo_id_idx"
  ON "contract_items"("equipment_combo_id");
CREATE INDEX "equipment_combos_organization_id_deleted_at_idx"
  ON "equipment_combos"("organization_id", "deleted_at");
CREATE INDEX "equipment_combos_consumer_account_id_deleted_at_idx"
  ON "equipment_combos"("consumer_account_id", "deleted_at");

ALTER TABLE "equipment_combos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_combos" FORCE ROW LEVEL SECURITY;

CREATE POLICY "equipment_combos_tenant_isolation" ON "equipment_combos"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "equipment_combos_support_global" ON "equipment_combos"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "equipment_combos_system_all" ON "equipment_combos"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "equipment_combos_gestor_portfolio" ON "equipment_combos"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "equipment_combos"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

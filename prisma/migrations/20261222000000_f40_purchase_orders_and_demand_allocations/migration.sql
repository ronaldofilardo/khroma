-- F40: Purchase Orders, Demand Allocations, EquipmentInventory reservation, and unique open ProductCompanyLink.

CREATE TYPE "purchase_order_status" AS ENUM ('RASCUNHO', 'ENVIADO', 'RECEBIMENTO_PARCIAL', 'RECEBIDO', 'CANCELADO');
CREATE TYPE "demand_allocation_status" AS ENUM ('PREVISTA', 'RESERVADA', 'DESPACHADA', 'CANCELADA');

ALTER TABLE "equipment_inventories"
  ADD COLUMN "reserved_for_request_id" UUID;

CREATE INDEX "equipment_inventories_reserved_for_request_id_idx"
  ON "equipment_inventories"("reserved_for_request_id");

ALTER TABLE "equipment_inventories"
  ADD CONSTRAINT "equipment_inventories_reserved_for_request_id_fkey"
  FOREIGN KEY ("reserved_for_request_id") REFERENCES "equipment_requests"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "purchase_orders" (
  "id" UUID NOT NULL,
  "code" VARCHAR(40) NOT NULL,
  "supplier_id" UUID NOT NULL,
  "status" "purchase_order_status" NOT NULL DEFAULT 'RASCUNHO',
  "notes" TEXT,
  "sent_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,
  "deleted_at" TIMESTAMPTZ(3),
  CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "purchase_orders_code_key" ON "purchase_orders"("code");
CREATE INDEX "purchase_orders_supplier_id_status_idx" ON "purchase_orders"("supplier_id", "status");
CREATE INDEX "purchase_orders_deleted_at_idx" ON "purchase_orders"("deleted_at");

ALTER TABLE "purchase_orders"
  ADD CONSTRAINT "purchase_orders_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "responsible_companies"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "purchase_order_lines" (
  "id" UUID NOT NULL,
  "purchase_order_id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "received_quantity" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "purchase_order_lines_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "purchase_order_lines_purchase_order_id_product_id_key"
  ON "purchase_order_lines"("purchase_order_id", "product_id");
CREATE INDEX "purchase_order_lines_product_id_idx" ON "purchase_order_lines"("product_id");

ALTER TABLE "purchase_order_lines"
  ADD CONSTRAINT "purchase_order_lines_purchase_order_id_fkey"
  FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "purchase_order_lines"
  ADD CONSTRAINT "purchase_order_lines_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "demand_allocations" (
  "id" UUID NOT NULL,
  "purchase_order_line_id" UUID,
  "equipment_request_id" UUID NOT NULL,
  "inventory_id" UUID,
  "priority_rank" INTEGER NOT NULL DEFAULT 0,
  "status" "demand_allocation_status" NOT NULL DEFAULT 'PREVISTA',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,
  CONSTRAINT "demand_allocations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "demand_allocations_inventory_id_key" ON "demand_allocations"("inventory_id");
CREATE INDEX "demand_allocations_equipment_request_id_status_idx" ON "demand_allocations"("equipment_request_id", "status");
CREATE INDEX "demand_allocations_purchase_order_line_id_status_idx" ON "demand_allocations"("purchase_order_line_id", "status");
CREATE INDEX "demand_allocations_status_priority_rank_created_at_idx" ON "demand_allocations"("status", "priority_rank", "created_at");

ALTER TABLE "demand_allocations"
  ADD CONSTRAINT "demand_allocations_purchase_order_line_id_fkey"
  FOREIGN KEY ("purchase_order_line_id") REFERENCES "purchase_order_lines"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "demand_allocations"
  ADD CONSTRAINT "demand_allocations_equipment_request_id_fkey"
  FOREIGN KEY ("equipment_request_id") REFERENCES "equipment_requests"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "demand_allocations"
  ADD CONSTRAINT "demand_allocations_inventory_id_fkey"
  FOREIGN KEY ("inventory_id") REFERENCES "equipment_inventories"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "equipment_batches"
  ADD COLUMN "purchase_order_id" UUID,
  ADD COLUMN "purchase_order_line_id" UUID;

CREATE INDEX "equipment_batches_purchase_order_id_idx" ON "equipment_batches"("purchase_order_id");
CREATE INDEX "equipment_batches_purchase_order_line_id_idx" ON "equipment_batches"("purchase_order_line_id");

ALTER TABLE "equipment_batches"
  ADD CONSTRAINT "equipment_batches_purchase_order_id_fkey"
  FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "equipment_batches"
  ADD CONSTRAINT "equipment_batches_purchase_order_line_id_fkey"
  FOREIGN KEY ("purchase_order_line_id") REFERENCES "purchase_order_lines"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Deduplicate historical open company links safely before adding partial unique index.
UPDATE "product_company_links" AS older
SET "valid_to" = CURRENT_TIMESTAMP
WHERE older."valid_to" IS NULL
  AND EXISTS (
    SELECT 1
    FROM "product_company_links" AS newer
    WHERE newer."product_id" = older."product_id"
      AND newer."valid_to" IS NULL
      AND (newer."valid_from" > older."valid_from" OR (newer."valid_from" = older."valid_from" AND newer."id" > older."id"))
  );

CREATE UNIQUE INDEX IF NOT EXISTS "product_company_links_open_product_unique"
  ON "product_company_links"("product_id")
  WHERE "valid_to" IS NULL;

-- RLS: exclusive to SUPORTE and SYSTEM scopes.
ALTER TABLE "purchase_orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "purchase_orders" FORCE ROW LEVEL SECURITY;
CREATE POLICY "purchase_orders_support_all" ON "purchase_orders"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');
CREATE POLICY "purchase_orders_system_all" ON "purchase_orders"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

ALTER TABLE "purchase_order_lines" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "purchase_order_lines" FORCE ROW LEVEL SECURITY;
CREATE POLICY "purchase_order_lines_support_all" ON "purchase_order_lines"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');
CREATE POLICY "purchase_order_lines_system_all" ON "purchase_order_lines"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

ALTER TABLE "demand_allocations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "demand_allocations" FORCE ROW LEVEL SECURITY;
CREATE POLICY "demand_allocations_support_all" ON "demand_allocations"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');
CREATE POLICY "demand_allocations_system_all" ON "demand_allocations"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

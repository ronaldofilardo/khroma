-- DropForeignKey
ALTER TABLE "equipment_inventories" DROP CONSTRAINT "equipment_inventories_assigned_org_id_fkey";

-- AlterTable
ALTER TABLE "equipment_inventories" ADD COLUMN     "batch_id" UUID,
ALTER COLUMN "assigned_org_id" DROP NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'EM_ESTOQUE';

-- CreateTable
CREATE TABLE "equipment_batches" (
    "id" UUID NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "supplier_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "equipment_batches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "equipment_batches_code_key" ON "equipment_batches"("code");

-- CreateIndex
CREATE INDEX "equipment_batches_supplier_id_idx" ON "equipment_batches"("supplier_id");

-- CreateIndex
CREATE INDEX "equipment_batches_product_id_idx" ON "equipment_batches"("product_id");

-- CreateIndex
CREATE INDEX "equipment_inventories_batch_id_idx" ON "equipment_inventories"("batch_id");

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "equipment_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_assigned_org_id_fkey" FOREIGN KEY ("assigned_org_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_batches" ADD CONSTRAINT "equipment_batches_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "responsible_companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_batches" ADD CONSTRAINT "equipment_batches_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS
ALTER TABLE "equipment_batches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_batches" FORCE ROW LEVEL SECURITY;

CREATE POLICY "equipment_batches_support_all" ON "equipment_batches"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "equipment_batches_system_all" ON "equipment_batches"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

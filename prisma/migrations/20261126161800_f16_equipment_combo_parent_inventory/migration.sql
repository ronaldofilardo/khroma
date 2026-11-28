-- AlterTable
ALTER TABLE "equipment_inventories" ADD COLUMN "parent_inventory_id" UUID;

-- CreateIndex
CREATE INDEX "equipment_inventories_parent_inventory_id_idx" ON "equipment_inventories"("parent_inventory_id");

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_parent_inventory_id_fkey" FOREIGN KEY ("parent_inventory_id") REFERENCES "equipment_inventories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

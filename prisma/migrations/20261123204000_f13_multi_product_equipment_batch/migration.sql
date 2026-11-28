-- DropForeignKey
ALTER TABLE "equipment_batches" DROP CONSTRAINT "equipment_batches_product_id_fkey";

-- AlterTable
ALTER TABLE "equipment_batches" ALTER COLUMN "product_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "equipment_batches" ADD CONSTRAINT "equipment_batches_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

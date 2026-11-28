-- AlterTable
ALTER TABLE "consumer_accounts" ADD COLUMN     "address_number" VARCHAR(20),
ADD COLUMN     "cep" VARCHAR(9),
ADD COLUMN     "document" VARCHAR(18),
ADD COLUMN     "email" VARCHAR(160),
ADD COLUMN     "person_type" VARCHAR(4),
ADD COLUMN     "phone" VARCHAR(20),
ADD COLUMN     "responsible_cpf" VARCHAR(14),
ADD COLUMN     "responsible_email" VARCHAR(160),
ADD COLUMN     "responsible_name" VARCHAR(160),
ADD COLUMN     "responsible_phone" VARCHAR(20),
ADD COLUMN     "responsible_role" VARCHAR(80);

-- AlterTable
ALTER TABLE "contract_items" ADD COLUMN     "parent_item_id" UUID,
ADD COLUMN     "serial_number" VARCHAR(100);

-- AlterTable
ALTER TABLE "equipment_requests" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "address_number" VARCHAR(40),
ADD COLUMN     "cep" VARCHAR(12),
ADD COLUMN     "phone" VARCHAR(40),
ADD COLUMN     "registration_status" VARCHAR(80),
ADD COLUMN     "registration_status_date" VARCHAR(30),
ADD COLUMN     "street" VARCHAR(255);

-- CreateIndex
CREATE INDEX "contract_items_parent_item_id_idx" ON "contract_items"("parent_item_id");

-- AddForeignKey
ALTER TABLE "contract_items" ADD CONSTRAINT "contract_items_parent_item_id_fkey" FOREIGN KEY ("parent_item_id") REFERENCES "contract_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

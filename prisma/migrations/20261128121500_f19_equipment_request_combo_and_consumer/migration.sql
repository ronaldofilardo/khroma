-- AlterTable
ALTER TABLE "equipment_requests" ADD COLUMN "combo_camera_product_id" UUID,
ADD COLUMN "combo_cameras_count" INTEGER,
ADD COLUMN "consumer_account_id" UUID,
ADD COLUMN "is_combo" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "equipment_requests_consumer_account_id_idx" ON "equipment_requests"("consumer_account_id");

-- AddForeignKey
ALTER TABLE "equipment_requests" ADD CONSTRAINT "equipment_requests_consumer_account_id_fkey" FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_requests" ADD CONSTRAINT "equipment_requests_combo_camera_product_id_fkey" FOREIGN KEY ("combo_camera_product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

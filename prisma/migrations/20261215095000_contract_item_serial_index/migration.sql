-- CreateIndex
CREATE INDEX "contract_items_serial_number_deleted_at_idx" ON "contract_items"("serial_number", "deleted_at");

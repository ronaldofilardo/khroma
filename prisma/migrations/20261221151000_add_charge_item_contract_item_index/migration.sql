-- Add index on charge_items.contract_item_id for stock tracking and related charge lookups.
CREATE INDEX "charge_items_contract_item_id_idx" ON "charge_items"("contract_item_id");

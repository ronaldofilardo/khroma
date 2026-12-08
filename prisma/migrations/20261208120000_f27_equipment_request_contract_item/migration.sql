-- F27: vincula cada pedido de remessa ao ativo (ContractItem) que o originou.
-- Pedidos antigos permanecem com NULL e seguem o fluxo manual de vínculo do S/N.

ALTER TABLE "equipment_requests" ADD COLUMN "contract_item_id" UUID;

ALTER TABLE "equipment_requests"
  ADD CONSTRAINT "equipment_requests_contract_item_id_fkey"
  FOREIGN KEY ("contract_item_id") REFERENCES "contract_items"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "equipment_requests_contract_item_id_idx"
  ON "equipment_requests"("contract_item_id");

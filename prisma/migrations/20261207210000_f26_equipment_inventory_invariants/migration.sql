-- Fatia 3: Backfill idempotente de resíduos de custódia e CHECK de invariantes por status.

UPDATE "equipment_inventories"
SET "assigned_org_id" = NULL,
    "current_consumer_account_id" = NULL,
    "installed_at" = NULL,
    "activation_status" = NULL
WHERE "status" IN ('EM_ESTOQUE', 'EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR')
  AND ("assigned_org_id" IS NOT NULL OR "current_consumer_account_id" IS NOT NULL);

UPDATE "equipment_inventories"
SET "current_consumer_account_id" = NULL,
    "installed_at" = NULL
WHERE "status" IN ('EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR')
  AND "current_consumer_account_id" IS NOT NULL;

ALTER TABLE "equipment_inventories"
  ADD CONSTRAINT "equipment_inventories_status_invariants"
  CHECK (
    (status = 'EM_ESTOQUE' AND distributor_org_id IS NULL AND assigned_org_id IS NULL AND current_consumer_account_id IS NULL)
    OR (status IN ('EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR') AND distributor_org_id IS NOT NULL AND assigned_org_id IS NULL AND current_consumer_account_id IS NULL)
    OR (status IN ('EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR') AND assigned_org_id IS NOT NULL AND current_consumer_account_id IS NULL)
    OR (status = 'INSTALADO' AND assigned_org_id IS NOT NULL AND current_consumer_account_id IS NOT NULL)
    OR (status IN ('RMA_DEFEITO', 'BAIXADO'))
  );

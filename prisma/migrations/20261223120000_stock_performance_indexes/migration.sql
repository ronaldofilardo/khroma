-- Fatia 1 (Spec EGM Performance Estoque): índices aditivos expand-only (R-10 / R-50).
-- Usa CREATE INDEX padrão (sem CONCURRENTLY) porque o Prisma executa migrations dentro de transação.

-- Paginação e escopo principal do rastreio unificado (SUPORTE, INTEGRADOR, GESTOR)
CREATE INDEX IF NOT EXISTS "equipment_inventories_created_at_id_idx"
  ON "equipment_inventories" ("created_at" DESC, "id" ASC);

CREATE INDEX IF NOT EXISTS "equipment_inventories_assigned_org_id_created_at_id_idx"
  ON "equipment_inventories" ("assigned_org_id", "created_at" DESC, "id" ASC);

CREATE INDEX IF NOT EXISTS "equipment_inventories_distributor_org_id_created_at_id_idx"
  ON "equipment_inventories" ("distributor_org_id", "created_at" DESC, "id" ASC);

-- Índices parciais para estoque raiz e fila FIFO central (Prisma 6 não expressa WHERE em @@index)
CREATE INDEX IF NOT EXISTS "equipment_inventories_status_product_root_idx"
  ON "equipment_inventories" ("status", "product_id")
  WHERE "parent_inventory_id" IS NULL;

CREATE INDEX IF NOT EXISTS "equipment_inventories_central_free_fifo_idx"
  ON "equipment_inventories" ("created_at" ASC)
  WHERE "status" = 'EM_ESTOQUE' AND "parent_inventory_id" IS NULL;

-- Fila FIFO de pedidos para SUPORTE_CENTRAL e consolidação de demanda
CREATE INDEX IF NOT EXISTS "equipment_requests_destination_status_created_at_idx"
  ON "equipment_requests" ("destination", "status", "created_at" ASC);

-- Acelera DISTINCT ON (inventory_id) ORDER BY dispatched_at DESC na CTE latest_req
CREATE INDEX IF NOT EXISTS "equipment_request_fulfillments_inventory_id_dispatched_at_idx"
  ON "equipment_request_fulfillments" ("inventory_id", "dispatched_at" DESC);

-- Índice parcial para primary_comodato
CREATE INDEX IF NOT EXISTS "comodato_charge_inventories_active_idx"
  ON "comodato_charge_inventories" ("inventory_id", "linked_at" DESC)
  WHERE "status" IN ('ACTIVE', 'RESERVED');

-- Índice parcial para current_hw (evita scan em histórico deletado ou substituído)
CREATE INDEX IF NOT EXISTS "contract_items_serial_active_idx"
  ON "contract_items" ("serial_number", "created_at" DESC)
  WHERE "serial_number" IS NOT NULL AND "deleted_at" IS NULL AND "replaced_by_item_id" IS NULL;

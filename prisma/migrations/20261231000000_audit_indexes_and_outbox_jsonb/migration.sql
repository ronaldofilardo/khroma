-- Auditoria EGM (P0 + P1): índices aditivos de FK, ordenação/filtro,
-- expressão JSONB em outbox_events (XEQMATE) e alinhamento soft-delete em users.
-- Usa CREATE INDEX padrão (sem CONCURRENTLY) porque o Prisma executa migrations em transação.

-- 1. Índice parcial composto para expressão JSONB em outbox_events (XEQMATE)
CREATE INDEX IF NOT EXISTS "outbox_events_xeqmate_account_created_idx"
  ON "outbox_events" (("payload"->'target'->>'consumerAccountId'), "created_at" DESC, "id" DESC)
  WHERE "target_system" = 'XEQMATE';

-- 2. As 7 chaves estrangeiras sem índice na liderança
CREATE INDEX IF NOT EXISTS "login_attempts_user_id_idx"
  ON "login_attempts"("user_id");

CREATE INDEX IF NOT EXISTS "product_participations_company_id_idx"
  ON "product_participations"("company_id");

CREATE INDEX IF NOT EXISTS "legal_acceptances_version_id_idx"
  ON "legal_acceptances"("version_id");

CREATE INDEX IF NOT EXISTS "equipment_requests_combo_camera_product_id_idx"
  ON "equipment_requests"("combo_camera_product_id");

CREATE INDEX IF NOT EXISTS "integrator_margin_configs_product_id_idx"
  ON "integrator_margin_configs"("product_id");

CREATE INDEX IF NOT EXISTS "integrator_margin_service_items_product_id_idx"
  ON "integrator_margin_service_items"("product_id");

CREATE INDEX IF NOT EXISTS "closing_report_disputes_complement_charge_id_idx"
  ON "closing_report_disputes"("complement_charge_id");

-- 3. Índices compostos e de ordenação para queries quentes
CREATE INDEX IF NOT EXISTS "legal_acceptances_user_id_version_id_idx"
  ON "legal_acceptances"("user_id", "version_id");

CREATE INDEX IF NOT EXISTS "notification_recipients_user_id_created_at_id_idx"
  ON "notification_recipients"("user_id", "created_at" DESC, "id" DESC);

CREATE INDEX IF NOT EXISTS "outbox_events_created_at_idx"
  ON "outbox_events"("created_at" DESC);

CREATE INDEX IF NOT EXISTS "leads_status_idx"
  ON "leads"("status");

-- 4. Alinhamento com phase4b_partial_unique_indexes (soft-delete libera recadastro)
DROP INDEX IF EXISTS "users_document_hash_key";
CREATE UNIQUE INDEX "users_document_hash_key"
  ON "users"("document_hash")
  WHERE "deleted_at" IS NULL;

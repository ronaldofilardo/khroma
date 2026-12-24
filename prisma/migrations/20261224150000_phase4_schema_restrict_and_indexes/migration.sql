-- Phase 4a Schema Hygiene (Expand-and-Contract, additive & non-destructive):
-- 1. Convert 3 risky ON DELETE CASCADE FKs to ON DELETE RESTRICT:
--    - contract_items.parent_item_id
--    - comodato_charge_inventories.comodato_charge_id
--    - charge_item_contract_items.charge_item_id
-- 2. Add missing indexes on high-traffic FK and filter columns.

-- ---------------------------------------------------------------------------
-- 1. ON DELETE CASCADE -> RESTRICT (preserves contractual/financial audit trail)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'contract_items_parent_item_id_fkey'
  ) THEN
    ALTER TABLE "contract_items" DROP CONSTRAINT "contract_items_parent_item_id_fkey";
  END IF;
  ALTER TABLE "contract_items"
    ADD CONSTRAINT "contract_items_parent_item_id_fkey"
    FOREIGN KEY ("parent_item_id") REFERENCES "contract_items"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'comodato_charge_inventories_comodato_charge_id_fkey'
  ) THEN
    ALTER TABLE "comodato_charge_inventories" DROP CONSTRAINT "comodato_charge_inventories_comodato_charge_id_fkey";
  END IF;
  ALTER TABLE "comodato_charge_inventories"
    ADD CONSTRAINT "comodato_charge_inventories_comodato_charge_id_fkey"
    FOREIGN KEY ("comodato_charge_id") REFERENCES "comodato_charges"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'charge_item_contract_items_charge_item_id_fkey'
  ) THEN
    ALTER TABLE "charge_item_contract_items" DROP CONSTRAINT "charge_item_contract_items_charge_item_id_fkey";
  END IF;
  ALTER TABLE "charge_item_contract_items"
    ADD CONSTRAINT "charge_item_contract_items_charge_item_id_fkey"
    FOREIGN KEY ("charge_item_id") REFERENCES "charge_items"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Missing FK and dashboard/filter indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS "contract_items_product_id_idx" ON "contract_items"("product_id");
CREATE INDEX IF NOT EXISTS "contract_items_organization_id_activation_status_deleted_at_idx" ON "contract_items"("organization_id", "activation_status", "deleted_at");

CREATE INDEX IF NOT EXISTS "integrator_asaas_customers_consumer_account_id_idx" ON "integrator_asaas_customers"("consumer_account_id");

CREATE INDEX IF NOT EXISTS "charges_manager_id_idx" ON "charges"("manager_id");
CREATE INDEX IF NOT EXISTS "charges_status_due_date_idx" ON "charges"("status", "due_date");
CREATE INDEX IF NOT EXISTS "charges_deleted_at_idx" ON "charges"("deleted_at");

CREATE INDEX IF NOT EXISTS "charge_items_organization_id_idx" ON "charge_items"("organization_id");
CREATE INDEX IF NOT EXISTS "charge_items_product_id_idx" ON "charge_items"("product_id");

CREATE INDEX IF NOT EXISTS "comodato_charges_product_id_idx" ON "comodato_charges"("product_id");

CREATE INDEX IF NOT EXISTS "closing_reports_manager_id_idx" ON "closing_reports"("manager_id");
CREATE INDEX IF NOT EXISTS "closing_reports_superseded_by_id_idx" ON "closing_reports"("superseded_by_id");

CREATE INDEX IF NOT EXISTS "closing_report_lines_organization_id_idx" ON "closing_report_lines"("organization_id");
CREATE INDEX IF NOT EXISTS "closing_report_lines_contract_item_id_idx" ON "closing_report_lines"("contract_item_id");
CREATE INDEX IF NOT EXISTS "closing_report_lines_consumer_account_id_idx" ON "closing_report_lines"("consumer_account_id");
CREATE INDEX IF NOT EXISTS "closing_report_lines_charge_id_idx" ON "closing_report_lines"("charge_id");

CREATE INDEX IF NOT EXISTS "asaas_events_processed_at_idx" ON "asaas_events"("processed_at");
CREATE INDEX IF NOT EXISTS "asaas_events_organization_id_idx" ON "asaas_events"("organization_id");

CREATE INDEX IF NOT EXISTS "distribution_lines_actor_company_id_idx" ON "distribution_lines"("actor_company_id");

CREATE INDEX IF NOT EXISTS "legal_acceptances_user_id_idx" ON "legal_acceptances"("user_id");
CREATE INDEX IF NOT EXISTS "legal_acceptances_session_id_idx" ON "legal_acceptances"("session_id");

CREATE INDEX IF NOT EXISTS "comodato_withdrawals_manager_id_idx" ON "comodato_withdrawals"("manager_id");
CREATE INDEX IF NOT EXISTS "comodato_withdrawals_comodato_charge_id_idx" ON "comodato_withdrawals"("comodato_charge_id");
CREATE INDEX IF NOT EXISTS "comodato_withdrawals_consumer_account_id_idx" ON "comodato_withdrawals"("consumer_account_id");

CREATE INDEX IF NOT EXISTS "location_checkins_point_id_idx" ON "location_checkins"("point_id");
CREATE INDEX IF NOT EXISTS "location_checkins_actor_user_id_idx" ON "location_checkins"("actor_user_id");

-- F45 (Onda 3 / EGM P2): Integridade referencial aditiva (FKs NOT VALID -> VALIDATE),
-- CHECK de exclusividade em distribution_invoices, índice JSONB parcial em outbox_events
-- para contractItemId (XEQMATE) e troca de ON DELETE CASCADE -> RESTRICT nas trilhas
-- append-only (lead_events, location_checkin_items).
-- ZERO perda de dados; 0 órfãos verificados em TEST_DB e DEV_DB.

-- 1. FKs ausentes (organization_id -> organizations.id)
ALTER TABLE "consumer_accounts" ADD CONSTRAINT "consumer_accounts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "consumer_accounts" VALIDATE CONSTRAINT "consumer_accounts_organization_id_fkey";

ALTER TABLE "contract_items" ADD CONSTRAINT "contract_items_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "contract_items" VALIDATE CONSTRAINT "contract_items_organization_id_fkey";

ALTER TABLE "charges" ADD CONSTRAINT "charges_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "charges" VALIDATE CONSTRAINT "charges_organization_id_fkey";

ALTER TABLE "charge_items" ADD CONSTRAINT "charge_items_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "charge_items" VALIDATE CONSTRAINT "charge_items_organization_id_fkey";

ALTER TABLE "closing_reports" ADD CONSTRAINT "closing_reports_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "closing_reports" VALIDATE CONSTRAINT "closing_reports_organization_id_fkey";

ALTER TABLE "closing_report_lines" ADD CONSTRAINT "closing_report_lines_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "closing_report_lines" VALIDATE CONSTRAINT "closing_report_lines_organization_id_fkey";

ALTER TABLE "operational_fee_entries" ADD CONSTRAINT "operational_fee_entries_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "operational_fee_entries" VALIDATE CONSTRAINT "operational_fee_entries_organization_id_fkey";

ALTER TABLE "access_blocks" ADD CONSTRAINT "access_blocks_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "access_blocks" VALIDATE CONSTRAINT "access_blocks_organization_id_fkey";

ALTER TABLE "comodato_charges" ADD CONSTRAINT "comodato_charges_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "comodato_charges" VALIDATE CONSTRAINT "comodato_charges_organization_id_fkey";

ALTER TABLE "comodato_installments" ADD CONSTRAINT "comodato_installments_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "comodato_installments" VALIDATE CONSTRAINT "comodato_installments_organization_id_fkey";

ALTER TABLE "comodato_withdrawals" ADD CONSTRAINT "comodato_withdrawals_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "comodato_withdrawals" VALIDATE CONSTRAINT "comodato_withdrawals_organization_id_fkey";

ALTER TABLE "installation_locations" ADD CONSTRAINT "installation_locations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "installation_locations" VALIDATE CONSTRAINT "installation_locations_organization_id_fkey";

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "notifications" VALIDATE CONSTRAINT "notifications_organization_id_fkey";

-- 2. Demais FKs de negócio verificadas
ALTER TABLE "access_blocks" ADD CONSTRAINT "access_blocks_consumer_account_id_fkey" FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "access_blocks" VALIDATE CONSTRAINT "access_blocks_consumer_account_id_fkey";

ALTER TABLE "ddd_routes" ADD CONSTRAINT "ddd_routes_responsible_org_id_fkey" FOREIGN KEY ("responsible_org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "ddd_routes" VALIDATE CONSTRAINT "ddd_routes_responsible_org_id_fkey";

ALTER TABLE "leads" ADD CONSTRAINT "leads_assigned_org_id_fkey" FOREIGN KEY ("assigned_org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "leads" VALIDATE CONSTRAINT "leads_assigned_org_id_fkey";

ALTER TABLE "distribution_runs" ADD CONSTRAINT "distribution_runs_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "distribution_runs" VALIDATE CONSTRAINT "distribution_runs_product_id_fkey";

-- 3. Exclusividade mútua em distribution_invoices
ALTER TABLE "distribution_invoices"
  ADD CONSTRAINT "distribution_invoices_actor_exclusivity_chk"
  CHECK (("actor_company_id" IS NOT NULL) <> ("actor_org_id" IS NOT NULL)) NOT VALID;
ALTER TABLE "distribution_invoices" VALIDATE CONSTRAINT "distribution_invoices_actor_exclusivity_chk";

-- 4. Índice JSONB parcial em outbox_events para consulta LATERAL por contractItemId (XEQMATE)
CREATE INDEX IF NOT EXISTS "outbox_events_xeqmate_item_created_idx"
  ON "outbox_events" (((payload->'target'->>'contractItemId')), "created_at" DESC, "id" DESC)
  WHERE "target_system" = 'XEQMATE';

-- 5. Troca ON DELETE CASCADE -> RESTRICT em trilhas append-only
ALTER TABLE "lead_events" DROP CONSTRAINT "lead_events_lead_id_fkey";
ALTER TABLE "lead_events" ADD CONSTRAINT "lead_events_lead_id_fkey"
  FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "location_checkin_items" DROP CONSTRAINT "location_checkin_items_checkin_id_fkey";
ALTER TABLE "location_checkin_items" ADD CONSTRAINT "location_checkin_items_checkin_id_fkey"
  FOREIGN KEY ("checkin_id") REFERENCES "location_checkins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

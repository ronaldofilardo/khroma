-- Onda de Fechamento (f47): fecha lacunas da auditoria Goldfish-Review sobre o Spec Mestre (EGM Fase 1B).
-- Zero operacoes destrutivas de dados.

-- 1. Exigir current_actor_is_integrator_owner nas policies pendentes
DROP POLICY IF EXISTS "integrator_account_margin_defaults_integrator_select" ON "integrator_account_margin_defaults";
DROP POLICY IF EXISTS "integrator_account_margin_defaults_integrator_insert" ON "integrator_account_margin_defaults";
DROP POLICY IF EXISTS "integrator_account_margin_defaults_integrator_update" ON "integrator_account_margin_defaults";
DROP POLICY IF EXISTS "integrator_account_margin_defaults_integrator_delete" ON "integrator_account_margin_defaults";

CREATE POLICY "integrator_account_margin_defaults_integrator_select" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_account_margin_defaults_integrator_insert" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_account_margin_defaults_integrator_update" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_account_margin_defaults_integrator_delete" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "leads_integrator_update" ON "leads";
CREATE POLICY "leads_integrator_update" ON "leads"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("assigned_org_id")
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("assigned_org_id")
  );

DROP POLICY IF EXISTS "lead_events_integrator_insert" ON "lead_events";
CREATE POLICY "lead_events_integrator_insert" ON "lead_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND public.current_actor_is_integrator_owner(NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid)
    AND EXISTS (
      SELECT 1 FROM "leads" l
      WHERE l."id" = "lead_events"."lead_id"
        AND l."assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "equipment_requests_requester_insert" ON "equipment_requests";
DROP POLICY IF EXISTS "equipment_requests_requester_update" ON "equipment_requests";
CREATE POLICY "equipment_requests_requester_insert" ON "equipment_requests"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND (
      (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND public.current_actor_is_integrator_owner("requester_org_id"))
      OR (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND public.current_actor_is_org_admin("requester_org_id"))
    )
  );
CREATE POLICY "equipment_requests_requester_update" ON "equipment_requests"
  AS PERMISSIVE FOR UPDATE
  USING (
    "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND (
      (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND public.current_actor_is_integrator_owner("requester_org_id"))
      OR (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND public.current_actor_is_org_admin("requester_org_id"))
    )
  )
  WITH CHECK (
    "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND (
      (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND public.current_actor_is_integrator_owner("requester_org_id"))
      OR (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND public.current_actor_is_org_admin("requester_org_id"))
    )
  );

-- Remove policy de DELETE sem uso em codigo
DROP POLICY IF EXISTS "integrator_margin_service_items_integrator_delete" ON "integrator_margin_service_items";

-- 2. Restringe users_tenant_read tambem para ESTOQUISTA e COORDENADOR (leem apenas a propria linha via users_self_read)
DROP POLICY IF EXISTS "users_tenant_read" ON "users";
CREATE POLICY "users_tenant_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND pg_catalog.current_setting('app.current_scope', true) NOT IN ('PROCESSADOR', 'FUNCIONARIO', 'ESTOQUISTA', 'COORDENADOR')
  );

-- 3. outbox_events: permite reporte de erro (USER_ERROR_REPORT -> SUPPORT_QUEUE) via executeTenantTransaction
DROP POLICY IF EXISTS "outbox_events_authenticated_error_report_insert" ON "outbox_events";
CREATE POLICY "outbox_events_authenticated_error_report_insert" ON "outbox_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "target_system" = 'SUPPORT_QUEUE'
    AND "event_type" = 'USER_ERROR_REPORT'
    AND pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'FUNCIONARIO', 'COORDENADOR', 'ESTOQUISTA', 'PROCESSADOR'
    )
  );

DROP POLICY IF EXISTS "role_scope_insert_guard" ON "public"."outbox_events";
CREATE POLICY "role_scope_insert_guard" ON "public"."outbox_events"
  AS RESTRICTIVE FOR INSERT
  WITH CHECK (
    COALESCE(pg_catalog.current_setting('app.current_scope', true), '') IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'FUNCIONARIO', 'COORDENADOR', 'ESTOQUISTA', 'PROCESSADOR', 'SYSTEM'
    )
  );

-- 4. Chave de idempotencia opcional para fila offline de check-in
ALTER TABLE "location_checkins" ADD COLUMN IF NOT EXISTS "client_event_id" VARCHAR(64);
CREATE UNIQUE INDEX IF NOT EXISTS "location_checkins_org_client_event_uidx"
  ON "location_checkins" ("organization_id", "client_event_id")
  WHERE "client_event_id" IS NOT NULL;

-- 5. ON DELETE CASCADE -> RESTRICT em purchase_order_lines e comodato_price_entries (NOT VALID -> VALIDATE)
ALTER TABLE "purchase_order_lines" DROP CONSTRAINT IF EXISTS "purchase_order_lines_purchase_order_id_fkey";
ALTER TABLE "purchase_order_lines"
  ADD CONSTRAINT "purchase_order_lines_purchase_order_id_fkey"
  FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "purchase_order_lines" VALIDATE CONSTRAINT "purchase_order_lines_purchase_order_id_fkey";

ALTER TABLE "comodato_price_entries" DROP CONSTRAINT IF EXISTS "comodato_price_entries_version_id_fkey";
ALTER TABLE "comodato_price_entries"
  ADD CONSTRAINT "comodato_price_entries_version_id_fkey"
  FOREIGN KEY ("version_id") REFERENCES "comodato_price_versions"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "comodato_price_entries" VALIDATE CONSTRAINT "comodato_price_entries_version_id_fkey";

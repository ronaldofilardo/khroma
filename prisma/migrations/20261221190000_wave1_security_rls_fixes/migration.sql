-- Wave 1 (EGM): Segurança & RLS (P0 #1-#7).
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- ---------------------------------------------------------------------------
-- 1. RLS em leads e lead_events (P0 #1)
-- ---------------------------------------------------------------------------
ALTER TABLE "leads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "leads" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leads_support_all" ON "leads";
CREATE POLICY "leads_support_all" ON "leads"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "leads_system_all" ON "leads";
CREATE POLICY "leads_system_all" ON "leads"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

DROP POLICY IF EXISTS "leads_integrator_read" ON "leads";
CREATE POLICY "leads_integrator_read" ON "leads"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "leads_integrator_update" ON "leads";
CREATE POLICY "leads_integrator_update" ON "leads"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "leads_gestor_read" ON "leads";
CREATE POLICY "leads_gestor_read" ON "leads"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND (
      "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      OR EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "leads"."assigned_org_id"
          AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      )
      OR (
        "status"::text = 'UNROUTED'
        AND EXISTS (
          SELECT 1 FROM "ddd_routes" dr
          WHERE dr."ddd" = "leads"."ddd"
            AND dr."responsible_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
            AND dr."active" = true
        )
      )
    )
  );

DROP POLICY IF EXISTS "leads_gestor_update" ON "leads";
CREATE POLICY "leads_gestor_update" ON "leads"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND (
      "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      OR EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "leads"."assigned_org_id"
          AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      )
      OR (
        "status"::text = 'UNROUTED'
        AND EXISTS (
          SELECT 1 FROM "ddd_routes" dr
          WHERE dr."ddd" = "leads"."ddd"
            AND dr."responsible_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
            AND dr."active" = true
        )
      )
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND (
      "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      OR EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "leads"."assigned_org_id"
          AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      )
    )
  );

ALTER TABLE "lead_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lead_events" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lead_events_support_all" ON "lead_events";
CREATE POLICY "lead_events_support_all" ON "lead_events"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "lead_events_system_all" ON "lead_events";
CREATE POLICY "lead_events_system_all" ON "lead_events"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

DROP POLICY IF EXISTS "lead_events_integrator_read" ON "lead_events";
CREATE POLICY "lead_events_integrator_read" ON "lead_events"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "leads" l
      WHERE l."id" = "lead_events"."lead_id"
        AND l."assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "lead_events_integrator_insert" ON "lead_events";
CREATE POLICY "lead_events_integrator_insert" ON "lead_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "leads" l
      WHERE l."id" = "lead_events"."lead_id"
        AND l."assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "lead_events_gestor_read" ON "lead_events";
CREATE POLICY "lead_events_gestor_read" ON "lead_events"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "leads" l
      WHERE l."id" = "lead_events"."lead_id"
    )
  );

DROP POLICY IF EXISTS "lead_events_gestor_insert" ON "lead_events";
CREATE POLICY "lead_events_gestor_insert" ON "lead_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "leads" l
      WHERE l."id" = "lead_events"."lead_id"
    )
  );

-- ---------------------------------------------------------------------------
-- 2. RLS users e sessions para carteira do GESTOR (P0 #2)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "users_manager_portfolio_update" ON "users";
CREATE POLICY "users_manager_portfolio_update" ON "users"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "sessions_manager_portfolio_read" ON "sessions";
CREATE POLICY "sessions_manager_portfolio_read" ON "sessions"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "sessions_manager_portfolio_revoke" ON "sessions";
CREATE POLICY "sessions_manager_portfolio_revoke" ON "sessions"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 3. RLS + trigger de coluna para GESTOR em closing_reports (P0 #3)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION guard_closing_report_gestor_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('app.current_scope', true) = 'GESTOR' THEN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."manager_id" IS DISTINCT FROM OLD."manager_id"
       OR NEW."period" IS DISTINCT FROM OLD."period"
       OR NEW."due_date" IS DISTINCT FROM OLD."due_date"
       OR NEW."total_amount" IS DISTINCT FROM OLD."total_amount"
       OR NEW."interest_amount" IS DISTINCT FROM OLD."interest_amount"
       OR NEW."fine_amount" IS DISTINCT FROM OLD."fine_amount"
       OR NEW."status" IS DISTINCT FROM OLD."status"
       OR NEW."asaas_charge_id" IS DISTINCT FROM OLD."asaas_charge_id"
       OR NEW."generated_at" IS DISTINCT FROM OLD."generated_at"
       OR NEW."paid_at" IS DISTINCT FROM OLD."paid_at"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by"
       OR NEW."version" IS DISTINCT FROM OLD."version"
       OR NEW."cutoff_date" IS DISTINCT FROM OLD."cutoff_date"
       OR NEW."superseded_by_id" IS DISTINCT FROM OLD."superseded_by_id"
       OR NEW."accepted_at" IS DISTINCT FROM OLD."accepted_at"
       OR NEW."accepted_by" IS DISTINCT FROM OLD."accepted_by" THEN
      RAISE EXCEPTION 'Gestor só pode atualizar held_amount do fechamento pós-emissão.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "trg_guard_closing_report_gestor_update" ON "closing_reports";
CREATE TRIGGER "trg_guard_closing_report_gestor_update"
  BEFORE UPDATE ON "closing_reports"
  FOR EACH ROW
  EXECUTE FUNCTION guard_closing_report_gestor_update();

DROP POLICY IF EXISTS "closing_reports_gestor_update" ON "closing_reports";
CREATE POLICY "closing_reports_gestor_update" ON "closing_reports"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "status"::text IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_RESOLUCAO', 'VENCIDO', 'QUITADO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_reports"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "status"::text IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_RESOLUCAO', 'VENCIDO', 'QUITADO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "closing_reports"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 4. RLS + trigger de coluna para INTEGRADOR em closing_report_disputes (P0 #4)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION guard_closing_dispute_integrator_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('app.current_scope', true) = 'INTEGRADOR' THEN
    IF OLD."status"::text <> 'CONFIRMADA'
       OR OLD."charged_at" IS NOT NULL
       OR NEW."charged_at" IS NULL THEN
      RAISE EXCEPTION 'Integrador só pode registrar charged_at em contestação CONFIRMADA ainda não cobrada.';
    END IF;
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."report_id" IS DISTINCT FROM OLD."report_id"
       OR NEW."line_id" IS DISTINCT FROM OLD."line_id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."manager_id" IS DISTINCT FROM OLD."manager_id"
       OR NEW."status" IS DISTINCT FROM OLD."status"
       OR NEW."reason_code" IS DISTINCT FROM OLD."reason_code"
       OR NEW."reason" IS DISTINCT FROM OLD."reason"
       OR NEW."resolution_note" IS DISTINCT FROM OLD."resolution_note"
       OR NEW."opened_by" IS DISTINCT FROM OLD."opened_by"
       OR NEW."opened_at" IS DISTINCT FROM OLD."opened_at"
       OR NEW."resolved_by" IS DISTINCT FROM OLD."resolved_by"
       OR NEW."resolved_at" IS DISTINCT FROM OLD."resolved_at"
       OR NEW."complement_charge_id" IS DISTINCT FROM OLD."complement_charge_id" THEN
      RAISE EXCEPTION 'Integrador não pode alterar campos protegidos da contestação.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "trg_guard_closing_dispute_integrator_update" ON "closing_report_disputes";
CREATE TRIGGER "trg_guard_closing_dispute_integrator_update"
  BEFORE UPDATE ON "closing_report_disputes"
  FOR EACH ROW
  EXECUTE FUNCTION guard_closing_dispute_integrator_update();

DROP POLICY IF EXISTS "closing_report_disputes_integrator_update" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_integrator_update" ON "closing_report_disputes"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "status"::text = 'CONFIRMADA'
    AND "charged_at" IS NULL
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "status"::text = 'CONFIRMADA'
    AND "charged_at" IS NOT NULL
  );

-- ---------------------------------------------------------------------------
-- 5. RLS DELETE em comodato_charge_inventories para INTEGRADOR (P0 #5)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "comodato_charge_inventories_integrator_delete" ON "comodato_charge_inventories";
CREATE POLICY "comodato_charge_inventories_integrator_delete" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR DELETE
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND cc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND cc."status"::text = 'CANCELADA'
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Correção comodato_withdrawals_gestor_read (P0 #6)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "comodato_withdrawals_gestor_read" ON "comodato_withdrawals";
CREATE POLICY "comodato_withdrawals_gestor_read" ON "comodato_withdrawals"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- ---------------------------------------------------------------------------
-- 7. RLS + trigger de coluna para AUTH em users (P0 #7)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION guard_users_auth_login_state_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('app.current_scope', true) = 'AUTH' THEN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."email" IS DISTINCT FROM OLD."email"
       OR NEW."full_name" IS DISTINCT FROM OLD."full_name"
       OR NEW."password_hash" IS DISTINCT FROM OLD."password_hash"
       OR NEW."role" IS DISTINCT FROM OLD."role"
       OR NEW."status" IS DISTINCT FROM OLD."status"
       OR NEW."mfa_secret_encrypted" IS DISTINCT FROM OLD."mfa_secret_encrypted"
       OR NEW."mfa_enabled" IS DISTINCT FROM OLD."mfa_enabled"
       OR NEW."onboarded_at" IS DISTINCT FROM OLD."onboarded_at"
       OR NEW."onboarding_dismissed_at" IS DISTINCT FROM OLD."onboarding_dismissed_at"
       OR NEW."onboarding_completed_steps" IS DISTINCT FROM OLD."onboarding_completed_steps"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by"
       OR NEW."deleted_at" IS DISTINCT FROM OLD."deleted_at" THEN
      RAISE EXCEPTION 'Escopo AUTH só pode atualizar failed_login_count, locked_until, last_login_at e updated_at.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "trg_guard_users_auth_login_state_update" ON "users";
CREATE TRIGGER "trg_guard_users_auth_login_state_update"
  BEFORE UPDATE ON "users"
  FOR EACH ROW
  EXECUTE FUNCTION guard_users_auth_login_state_update();

DROP POLICY IF EXISTS "users_auth_login_state_update" ON "users";
CREATE POLICY "users_auth_login_state_update" ON "users"
  AS PERMISSIVE FOR UPDATE
  USING (current_setting('app.current_scope', true) = 'AUTH')
  WITH CHECK (current_setting('app.current_scope', true) = 'AUTH');

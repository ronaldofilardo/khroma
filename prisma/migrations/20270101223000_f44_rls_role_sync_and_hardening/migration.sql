-- F44 (Onda 1 / EGM P0): Sincronização exata RBAC <-> RLS, onboarding RLS,
-- geolocalização GESTOR (7B), isolamento FUNCIONARIO/PROCESSADOR,
-- hardening de funções SQL / triggers / rate_limit_buckets, eliminação de
-- FOR ALL não-administrativos e índices únicos parciais aditivos.
-- ZERO operações destrutivas sobre dados existentes.

-- ===========================================================================
-- 1. Hardening de funções SQL: search_path fixo + REVOKE ALL FROM PUBLIC
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.consume_rate_limit_bucket(
  p_key VARCHAR(180),
  p_limit INTEGER,
  p_window_ms INTEGER
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := CURRENT_TIMESTAMP;
  v_window_end TIMESTAMPTZ(3) := v_now + (pg_catalog.greatest(p_window_ms, 1000) || ' milliseconds')::INTERVAL;
  v_hits INTEGER;
  v_ends_at TIMESTAMPTZ(3);
  v_prev_scope text := pg_catalog.current_setting('app.current_scope', true);
BEGIN
  IF p_key IS NULL OR pg_catalog.btrim(p_key) = '' OR p_limit < 1 THEN
    RETURN QUERY SELECT false, 0, 60;
    RETURN;
  END IF;

  PERFORM pg_catalog.set_config('app.current_scope', 'SYSTEM', true);

  INSERT INTO public."rate_limit_buckets" ("key", "hits", "window_ends_at", "updated_at")
  VALUES (p_key, 1, v_window_end, v_now)
  ON CONFLICT ("key") DO UPDATE SET
    "hits" = CASE
      WHEN public."rate_limit_buckets"."window_ends_at" <= v_now THEN 1
      ELSE public."rate_limit_buckets"."hits" + 1
    END,
    "window_ends_at" = CASE
      WHEN public."rate_limit_buckets"."window_ends_at" <= v_now THEN v_window_end
      ELSE public."rate_limit_buckets"."window_ends_at"
    END,
    "updated_at" = v_now
  RETURNING "hits", "window_ends_at" INTO v_hits, v_ends_at;

  PERFORM pg_catalog.set_config('app.current_scope', COALESCE(v_prev_scope, ''), true);

  IF v_hits > p_limit THEN
    RETURN QUERY SELECT
      false,
      0,
      pg_catalog.greatest(1, pg_catalog.ceil(EXTRACT(EPOCH FROM (v_ends_at - v_now)))::INTEGER);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, pg_catalog.greatest(0, p_limit - v_hits), 0;
END;
$$;

ALTER TABLE "rate_limit_buckets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "rate_limit_buckets" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rate_limit_buckets_system_all" ON "rate_limit_buckets";
CREATE POLICY "rate_limit_buckets_system_all" ON "rate_limit_buckets"
  AS PERMISSIVE FOR ALL
  USING (pg_catalog.current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'SYSTEM');

-- Padroniza search_path e revoga EXECUTE de PUBLIC em todas as funções/triggers.
ALTER FUNCTION public.emit_notification_in_tx(uuid, notification_kind, notification_category, notification_type, character varying, character varying, character varying, character varying, uuid, character varying, integer, uuid, user_role[]) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.resolve_notifications_in_tx(uuid, character varying, uuid) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.list_gestor_charge_health(uuid[]) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.list_processor_account_active_items(uuid) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.list_processor_account_items_overview(uuid[]) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.list_processor_outbox_signals(integer) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.list_processor_signal_accounts(integer) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.guard_closing_dispute_integrator_update() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.guard_closing_report_gestor_update() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.guard_closing_report_integrator_update() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.next_equipment_request_code() SET search_path = pg_catalog, pg_temp;

REVOKE ALL ON FUNCTION public.consume_rate_limit_bucket(character varying, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.emit_notification_in_tx(uuid, notification_kind, notification_category, notification_type, character varying, character varying, character varying, character varying, uuid, character varying, integer, uuid, user_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resolve_notifications_in_tx(uuid, character varying, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_gestor_charge_health(uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_processor_account_active_items(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_processor_account_items_overview(uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_processor_outbox_signals(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_processor_signal_accounts(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_closing_dispute_integrator_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_closing_report_gestor_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_closing_report_integrator_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_contract_items_gestor_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.next_equipment_request_code() FROM PUBLIC;

-- Atualiza guard_users_auth_login_state_update para incluir document_encrypted / document_hash e search_path.
CREATE OR REPLACE FUNCTION public.guard_users_auth_login_state_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF pg_catalog.current_setting('app.current_scope', true) = 'AUTH' THEN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."email" IS DISTINCT FROM OLD."email"
       OR NEW."full_name" IS DISTINCT FROM OLD."full_name"
       OR NEW."document_encrypted" IS DISTINCT FROM OLD."document_encrypted"
       OR NEW."document_hash" IS DISTINCT FROM OLD."document_hash"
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
REVOKE ALL ON FUNCTION public.guard_users_auth_login_state_update() FROM PUBLIC;

-- ===========================================================================
-- 2. users: onboarding self-update, trava de escalação de role e manager_portfolio
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.guard_users_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_scope text := COALESCE(pg_catalog.current_setting('app.current_scope', true), '');
BEGIN
  IF NEW."role" IS DISTINCT FROM OLD."role" AND v_scope NOT IN ('SUPORTE', 'SYSTEM') THEN
    RAISE EXCEPTION 'Apenas SUPORTE ou SYSTEM podem alterar o papel (role) de um usuário.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_users_role_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trg_guard_users_role_change" ON "users";
CREATE TRIGGER "trg_guard_users_role_change"
  BEFORE UPDATE ON "users"
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_users_role_change();

CREATE OR REPLACE FUNCTION public.guard_users_self_onboarding_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_scope text := COALESCE(pg_catalog.current_setting('app.current_scope', true), '');
  v_actor uuid := NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid;
BEGIN
  IF v_scope IN ('ESTOQUISTA', 'COORDENADOR', 'PROCESSADOR', 'FUNCIONARIO') THEN
    IF OLD."id" IS DISTINCT FROM v_actor THEN
      RAISE EXCEPTION 'Escopo % só pode atualizar o próprio registro de onboarding.', v_scope;
    END IF;
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."email" IS DISTINCT FROM OLD."email"
       OR NEW."full_name" IS DISTINCT FROM OLD."full_name"
       OR NEW."document_encrypted" IS DISTINCT FROM OLD."document_encrypted"
       OR NEW."document_hash" IS DISTINCT FROM OLD."document_hash"
       OR NEW."password_hash" IS DISTINCT FROM OLD."password_hash"
       OR NEW."role" IS DISTINCT FROM OLD."role"
       OR NEW."status" IS DISTINCT FROM OLD."status"
       OR NEW."mfa_secret_encrypted" IS DISTINCT FROM OLD."mfa_secret_encrypted"
       OR NEW."mfa_enabled" IS DISTINCT FROM OLD."mfa_enabled"
       OR NEW."last_login_at" IS DISTINCT FROM OLD."last_login_at"
       OR NEW."failed_login_count" IS DISTINCT FROM OLD."failed_login_count"
       OR NEW."locked_until" IS DISTINCT FROM OLD."locked_until"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by"
       OR NEW."deleted_at" IS DISTINCT FROM OLD."deleted_at" THEN
      RAISE EXCEPTION 'Escopo % só pode atualizar campos de onboarding do próprio usuário.', v_scope;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_users_self_onboarding_update() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trg_guard_users_self_onboarding_update" ON "users";
CREATE TRIGGER "trg_guard_users_self_onboarding_update"
  BEFORE UPDATE ON "users"
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_users_self_onboarding_update();

DROP POLICY IF EXISTS "users_self_onboarding_update" ON "users";
CREATE POLICY "users_self_onboarding_update" ON "users"
  AS PERMISSIVE FOR UPDATE
  USING (
    "id" = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid
    AND pg_catalog.current_setting('app.current_scope', true) IN ('ESTOQUISTA', 'COORDENADOR', 'PROCESSADOR', 'FUNCIONARIO')
  )
  WITH CHECK (
    "id" = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid
    AND pg_catalog.current_setting('app.current_scope', true) IN ('ESTOQUISTA', 'COORDENADOR', 'PROCESSADOR', 'FUNCIONARIO')
  );

-- Trava role permitido em users_tenant_insert.
DROP POLICY IF EXISTS "users_tenant_insert" ON "users";
CREATE POLICY "users_tenant_insert" ON "users"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("organization_id")
    AND (
      (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND "role"::text = 'COORDENADOR')
      OR (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND "role"::text = 'FUNCIONARIO')
    )
  );

-- Exige current_actor_is_org_admin em users_manager_portfolio_update e sessions_manager_portfolio_*.
DROP POLICY IF EXISTS "users_manager_portfolio_update" ON "users";
CREATE POLICY "users_manager_portfolio_update" ON "users"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "sessions_manager_portfolio_read" ON "sessions";
CREATE POLICY "sessions_manager_portfolio_read" ON "sessions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "sessions_manager_portfolio_revoke" ON "sessions";
CREATE POLICY "sessions_manager_portfolio_revoke" ON "sessions"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "revoked_at" IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM "users" u
      JOIN "organizations" o ON o."id" = u."organization_id"
      WHERE u."id" = "sessions"."user_id"
        AND u."role"::text IN ('INTEGRADOR', 'FUNCIONARIO')
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ===========================================================================
-- 3. Trigger de coluna em contract_items para FUNCIONARIO (somente check-in/localização)
-- ===========================================================================
CREATE OR REPLACE FUNCTION public.guard_contract_items_funcionario_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF pg_catalog.current_setting('app.current_scope', true) = 'FUNCIONARIO' THEN
    IF NEW."activation_status" IS DISTINCT FROM OLD."activation_status"
       AND NOT (OLD."activation_status"::text = 'AGUARDANDO_LOCALIZACAO' AND NEW."activation_status"::text = 'ATIVO') THEN
      RAISE EXCEPTION 'FUNCIONARIO só pode promover activation_status de AGUARDANDO_LOCALIZACAO para ATIVO via check-in.';
    END IF;
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."consumer_account_id" IS DISTINCT FROM OLD."consumer_account_id"
       OR NEW."product_id" IS DISTINCT FROM OLD."product_id"
       OR NEW."is_third_party_hardware" IS DISTINCT FROM OLD."is_third_party_hardware"
       OR NEW."third_party_category" IS DISTINCT FROM OLD."third_party_category"
       OR NEW."third_party_name" IS DISTINCT FROM OLD."third_party_name"
       OR NEW."third_party_manufacturer" IS DISTINCT FROM OLD."third_party_manufacturer"
       OR NEW."equipment_combo_id" IS DISTINCT FROM OLD."equipment_combo_id"
       OR NEW."parent_item_id" IS DISTINCT FROM OLD."parent_item_id"
       OR NEW."replaced_by_item_id" IS DISTINCT FROM OLD."replaced_by_item_id"
       OR NEW."description" IS DISTINCT FROM OLD."description"
       OR NEW."serial_number" IS DISTINCT FROM OLD."serial_number"
       OR NEW."status" IS DISTINCT FROM OLD."status"
       OR NEW."payment_confirmed_at" IS DISTINCT FROM OLD."payment_confirmed_at"
       OR NEW."confirmed_by" IS DISTINCT FROM OLD."confirmed_by"
       OR NEW."confirmation_reason" IS DISTINCT FROM OLD."confirmation_reason"
       OR NEW."disabled_reason" IS DISTINCT FROM OLD."disabled_reason"
       OR NEW."disabled_at" IS DISTINCT FROM OLD."disabled_at"
       OR NEW."location_bypass_reason" IS DISTINCT FROM OLD."location_bypass_reason"
       OR NEW."require_strong_proof" IS DISTINCT FROM OLD."require_strong_proof"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."deleted_at" IS DISTINCT FROM OLD."deleted_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by" THEN
      RAISE EXCEPTION 'FUNCIONARIO só pode atualizar campos de localização/instalação no item de contrato.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_contract_items_funcionario_update() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trg_guard_contract_items_funcionario_update" ON "contract_items";
CREATE TRIGGER "trg_guard_contract_items_funcionario_update"
  BEFORE UPDATE ON "contract_items"
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_contract_items_funcionario_update();

-- ===========================================================================
-- 4. audit_logs, consent_records e legal_documents (todos os papéis válidos)
-- ===========================================================================
DROP POLICY IF EXISTS "audit_logs_append" ON "audit_logs";
CREATE POLICY "audit_logs_append" ON "audit_logs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'ESTOQUISTA', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'CONSUMIDOR', 'PROCESSADOR', 'AUTH', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "consent_records_append" ON "consent_records";
CREATE POLICY "consent_records_append" ON "consent_records"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'ESTOQUISTA', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'CONSUMIDOR', 'PROCESSADOR', 'AUTH', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "legal_documents_authenticated_read" ON "legal_documents";
CREATE POLICY "legal_documents_authenticated_read" ON "legal_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'CONSUMIDOR', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "legal_document_versions_authenticated_read" ON "legal_document_versions";
CREATE POLICY "legal_document_versions_authenticated_read" ON "legal_document_versions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'CONSUMIDOR', 'SYSTEM'
    )
  );

-- ===========================================================================
-- 5. Eliminação de FOR ALL não-admin + endurecimento INTEGRADOR + FUNCIONARIO + GESTOR 7B
-- ===========================================================================
-- 5a. sessions (remove DELETE em sessions_owner_access e sessions_auth_access)
DROP POLICY IF EXISTS "sessions_owner_access" ON "sessions";
CREATE POLICY "sessions_owner_select" ON "sessions"
  AS PERMISSIVE FOR SELECT
  USING ("user_id" = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid);
CREATE POLICY "sessions_owner_revoke" ON "sessions"
  AS PERMISSIVE FOR UPDATE
  USING ("user_id" = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid)
  WITH CHECK (
    "user_id" = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid
    AND "revoked_at" IS NOT NULL
  );

DROP POLICY IF EXISTS "sessions_auth_access" ON "sessions";
CREATE POLICY "sessions_auth_select" ON "sessions"
  AS PERMISSIVE FOR SELECT
  USING (pg_catalog.current_setting('app.current_scope', true) = 'AUTH');
CREATE POLICY "sessions_auth_insert" ON "sessions"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'AUTH');
CREATE POLICY "sessions_auth_update" ON "sessions"
  AS PERMISSIVE FOR UPDATE
  USING (pg_catalog.current_setting('app.current_scope', true) = 'AUTH')
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'AUTH');

-- 5b. charges & charge_items (remove FOR ALL; INTEGRADOR sem DELETE físico)
DROP POLICY IF EXISTS "charges_integrator_all" ON "charges";
CREATE POLICY "charges_integrator_select" ON "charges"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "charges_integrator_insert" ON "charges"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "charges_integrator_update" ON "charges"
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

DROP POLICY IF EXISTS "charge_items_integrator_all" ON "charge_items";
CREATE POLICY "charge_items_integrator_select" ON "charge_items"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "charge_items_integrator_insert" ON "charge_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "charge_items_integrator_update" ON "charge_items"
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

-- 5c. charge_item_contract_items (remove FOR ALL; somente INTEGRADOR dono)
DROP POLICY IF EXISTS "charge_item_contract_items_tenant_isolation" ON "charge_item_contract_items";
CREATE POLICY "charge_item_contract_items_integrator_select" ON "charge_item_contract_items"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "charge_item_contract_items_integrator_insert" ON "charge_item_contract_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- 5d. comodato_charges, comodato_installments, comodato_withdrawals
DROP POLICY IF EXISTS "comodato_charges_integrator_insert" ON "comodato_charges";
CREATE POLICY "comodato_charges_integrator_insert" ON "comodato_charges"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "comodato_charges_tenant_update" ON "comodato_charges";
CREATE POLICY "comodato_charges_integrator_update" ON "comodato_charges"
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

DROP POLICY IF EXISTS "comodato_installments_integrator_insert" ON "comodato_installments";
CREATE POLICY "comodato_installments_integrator_insert" ON "comodato_installments"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "comodato_installments_tenant_update" ON "comodato_installments";
CREATE POLICY "comodato_installments_integrator_update" ON "comodato_installments"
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

DROP POLICY IF EXISTS "comodato_withdrawals_integrator_all" ON "comodato_withdrawals";
CREATE POLICY "comodato_withdrawals_integrator_select" ON "comodato_withdrawals"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "comodato_withdrawals_integrator_insert" ON "comodato_withdrawals"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "comodato_withdrawals_integrator_update" ON "comodato_withdrawals"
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

-- 5e. closing_reports & closing_report_disputes (somente INTEGRADOR dono)
DROP POLICY IF EXISTS "closing_reports_integrator_finalize" ON "closing_reports";
CREATE POLICY "closing_reports_integrator_finalize" ON "closing_reports"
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

DROP POLICY IF EXISTS "closing_report_disputes_integrator_insert" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_integrator_insert" ON "closing_report_disputes"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "closing_report_disputes_integrator_update" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_integrator_update" ON "closing_report_disputes"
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

DROP POLICY IF EXISTS "closing_report_disputes_integrator_delete" ON "closing_report_disputes";
CREATE POLICY "closing_report_disputes_integrator_delete" ON "closing_report_disputes"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- 5f. integrator_margin_* (somente INTEGRADOR dono)
DROP POLICY IF EXISTS "integrator_margin_configs_integrator_insert" ON "integrator_margin_configs";
CREATE POLICY "integrator_margin_configs_integrator_insert" ON "integrator_margin_configs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "integrator_margin_configs_integrator_update" ON "integrator_margin_configs";
CREATE POLICY "integrator_margin_configs_integrator_update" ON "integrator_margin_configs"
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

DROP POLICY IF EXISTS "integrator_margin_service_items_integrator_insert" ON "integrator_margin_service_items";
CREATE POLICY "integrator_margin_service_items_integrator_insert" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "integrator_margin_configs" mc
      WHERE mc."id" = "integrator_margin_service_items"."margin_config_id"
        AND mc."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND public.current_actor_is_integrator_owner(mc."organization_id")
    )
  );

DROP POLICY IF EXISTS "integrator_margin_service_items_integrator_update" ON "integrator_margin_service_items";
CREATE POLICY "integrator_margin_service_items_integrator_update" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "integrator_margin_configs" mc
      WHERE mc."id" = "integrator_margin_service_items"."margin_config_id"
        AND mc."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND public.current_actor_is_integrator_owner(mc."organization_id")
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "integrator_margin_configs" mc
      WHERE mc."id" = "integrator_margin_service_items"."margin_config_id"
        AND mc."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND public.current_actor_is_integrator_owner(mc."organization_id")
    )
  );

DROP POLICY IF EXISTS "integrator_margin_service_items_integrator_delete" ON "integrator_margin_service_items";
CREATE POLICY "integrator_margin_service_items_integrator_delete" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "integrator_margin_configs" mc
      WHERE mc."id" = "integrator_margin_service_items"."margin_config_id"
        AND mc."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND public.current_actor_is_integrator_owner(mc."organization_id")
    )
  );

-- 5g. equipment_combos, equipment_inventories, equipment_requests (remove FOR ALL)
DROP POLICY IF EXISTS "equipment_combos_tenant_isolation" ON "equipment_combos";
CREATE POLICY "equipment_combos_tenant_select" ON "equipment_combos"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "equipment_combos_integrator_insert" ON "equipment_combos"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "equipment_combos_integrator_update" ON "equipment_combos"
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

DROP POLICY IF EXISTS "equipment_inventories_integrator_isolation" ON "equipment_inventories";
CREATE POLICY "equipment_inventories_integrator_select" ON "equipment_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "equipment_inventories_integrator_update" ON "equipment_inventories"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "assigned_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "equipment_requests_requester_access" ON "equipment_requests";
CREATE POLICY "equipment_requests_requester_select" ON "equipment_requests"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'GESTOR')
    AND "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "equipment_requests_requester_insert" ON "equipment_requests"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'GESTOR')
    AND "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "equipment_requests_requester_update" ON "equipment_requests"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'GESTOR')
    AND "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'GESTOR')
    AND "requester_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

-- 5h. integrator_asaas_accounts & integrator_asaas_customers (remove FOR ALL)
DROP POLICY IF EXISTS "integrator_asaas_accounts_tenant_all" ON "integrator_asaas_accounts";
CREATE POLICY "integrator_asaas_accounts_tenant_select" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_asaas_accounts_tenant_insert" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_asaas_accounts_tenant_update" ON "integrator_asaas_accounts"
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

DROP POLICY IF EXISTS "integrator_asaas_customers_tenant_all" ON "integrator_asaas_customers";
CREATE POLICY "integrator_asaas_customers_tenant_select" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_asaas_customers_tenant_insert" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );
CREATE POLICY "integrator_asaas_customers_tenant_update" ON "integrator_asaas_customers"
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
CREATE POLICY "integrator_asaas_customers_tenant_delete" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- 5i. Geolocalização (remove FOR ALL; libera FUNCIONARIO em campo; GESTOR 7B em subdivisions/points)
DROP POLICY IF EXISTS "installation_locations_integrator_all" ON "installation_locations";
CREATE POLICY "installation_locations_team_select" ON "installation_locations"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "installation_locations_team_insert" ON "installation_locations"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "installation_locations_team_update" ON "installation_locations"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "location_subdivisions_integrator_all" ON "location_subdivisions";
CREATE POLICY "location_subdivisions_team_select" ON "location_subdivisions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "location_subdivisions_team_insert" ON "location_subdivisions"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "location_subdivisions_integrator_update" ON "location_subdivisions"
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
CREATE POLICY "location_subdivisions_gestor_portfolio_read" ON "location_subdivisions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "location_subdivisions"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "installation_points_integrator_all" ON "installation_points";
CREATE POLICY "installation_points_team_select" ON "installation_points"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "installation_points_team_insert" ON "installation_points"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "installation_points_integrator_update" ON "installation_points"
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
CREATE POLICY "installation_points_gestor_portfolio_read" ON "installation_points"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "installation_points"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "location_checkins_integrator_all" ON "location_checkins";
CREATE POLICY "location_checkins_team_select" ON "location_checkins"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "location_checkins_team_insert" ON "location_checkins"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "location_checkin_items_integrator_all" ON "location_checkin_items";
CREATE POLICY "location_checkin_items_team_select" ON "location_checkin_items"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );
CREATE POLICY "location_checkin_items_team_insert" ON "location_checkin_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

-- ===========================================================================
-- 6. Guardas AS RESTRICTIVE para os 4 escopos restritos (incl. FUNCIONARIO e PROCESSADOR)
-- ===========================================================================
DO $migration$
DECLARE
  target_table text;
  coordinator_read_tables text[] := ARRAY[
    'organizations', 'leads', 'lead_events', 'ddd_routes', 'users', 'sessions',
    'legal_documents', 'legal_document_versions', 'legal_acceptances',
    'notification_preferences', 'notification_recipients', 'notifications'
  ];
  estoquista_read_tables text[] := ARRAY[
    'organizations', 'users', 'sessions', 'products', 'responsible_companies',
    'equipment_batches', 'equipment_inventories', 'equipment_movements',
    'equipment_requests', 'equipment_request_fulfillments',
    'purchase_orders', 'purchase_order_lines', 'demand_allocations'
  ];
  funcionario_read_tables text[] := ARRAY[
    'organizations', 'users', 'sessions',
    'products', 'license_prices', 'product_service_links', 'comodato_price_versions', 'comodato_price_entries',
    'consumer_accounts', 'contract_items', 'equipment_combos', 'equipment_inventories',
    'access_blocks', 'outbox_events', 'geolocation_policy_configs',
    'installation_locations', 'location_subdivisions', 'installation_points',
    'location_checkins', 'location_checkin_items',
    'legal_documents', 'legal_document_versions', 'legal_acceptances',
    'notifications', 'notification_recipients', 'notification_preferences'
  ];
  processor_read_tables text[] := ARRAY[
    'organizations', 'users', 'sessions', 'outbox_events'
  ];

  coordinator_insert_tables text[] := ARRAY['audit_logs', 'consent_records', 'legal_acceptances', 'notification_preferences'];
  estoquista_insert_tables text[] := ARRAY['audit_logs', 'consent_records', 'equipment_inventories', 'equipment_movements'];
  funcionario_insert_tables text[] := ARRAY[
    'audit_logs', 'consent_records', 'legal_acceptances',
    'installation_locations', 'location_subdivisions', 'installation_points',
    'location_checkins', 'location_checkin_items',
    'outbox_events', 'notification_preferences'
  ];
  processor_insert_tables text[] := ARRAY['audit_logs', 'consent_records', 'outbox_events'];

  coordinator_update_tables text[] := ARRAY['users', 'sessions', 'notification_preferences', 'notification_recipients'];
  estoquista_update_tables text[] := ARRAY[
    'users', 'sessions', 'equipment_batches', 'purchase_orders', 'purchase_order_lines', 'demand_allocations'
  ];
  funcionario_update_tables text[] := ARRAY[
    'users', 'sessions', 'contract_items', 'equipment_inventories',
    'installation_locations', 'notification_preferences', 'notification_recipients'
  ];
  processor_update_tables text[] := ARRAY['users', 'sessions'];

  coordinator_delete_tables text[] := ARRAY['notification_preferences'];
  estoquista_delete_tables text[] := ARRAY['equipment_inventories', 'equipment_movements'];
  funcionario_delete_tables text[] := ARRAY['notification_preferences'];
  processor_delete_tables text[] := ARRAY[]::text[];
BEGIN
  FOR target_table IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 'role_scope_select_guard', 'public', target_table);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 'role_scope_insert_guard', 'public', target_table);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 'role_scope_update_guard', 'public', target_table);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 'role_scope_delete_guard', 'public', target_table);

    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR SELECT USING (
        (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''FUNCIONARIO'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''PROCESSADOR'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_select_guard', 'public', target_table,
      target_table, coordinator_read_tables,
      target_table, estoquista_read_tables,
      target_table, funcionario_read_tables,
      target_table, processor_read_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR INSERT WITH CHECK (
        (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''FUNCIONARIO'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''PROCESSADOR'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_insert_guard', 'public', target_table,
      target_table, coordinator_insert_tables,
      target_table, estoquista_insert_tables,
      target_table, funcionario_insert_tables,
      target_table, processor_insert_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR UPDATE
        USING (
          (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''FUNCIONARIO'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''PROCESSADOR'' OR %L = ANY(%L::text[]))
        )
        WITH CHECK (
          (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''FUNCIONARIO'' OR %L = ANY(%L::text[]))
          AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''PROCESSADOR'' OR %L = ANY(%L::text[]))
        )',
      'role_scope_update_guard', 'public', target_table,
      target_table, coordinator_update_tables,
      target_table, estoquista_update_tables,
      target_table, funcionario_update_tables,
      target_table, processor_update_tables,
      target_table, coordinator_update_tables,
      target_table, estoquista_update_tables,
      target_table, funcionario_update_tables,
      target_table, processor_update_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR DELETE USING (
        (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''FUNCIONARIO'' OR %L = ANY(%L::text[]))
        AND (COALESCE(pg_catalog.current_setting(''app.current_scope'', true), '''') <> ''PROCESSADOR'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_delete_guard', 'public', target_table,
      target_table, coordinator_delete_tables,
      target_table, estoquista_delete_tables,
      target_table, funcionario_delete_tables,
      target_table, processor_delete_tables
    );
  END LOOP;
END
$migration$;

-- Bloqueia PROCESSADOR de ler qualquer outro usuário em users além de si mesmo (zero-PII).
DROP POLICY IF EXISTS "users_tenant_read" ON "users";
CREATE POLICY "users_tenant_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND pg_catalog.current_setting('app.current_scope', true) NOT IN ('PROCESSADOR', 'FUNCIONARIO')
  );

-- Permite à equipe do integrador (INTEGRADOR/FUNCIONARIO) enfileirar sinais XEQMATE no check-in/ativação.
DROP POLICY IF EXISTS "outbox_events_team_xeqmate_insert" ON "outbox_events";
CREATE POLICY "outbox_events_team_xeqmate_insert" ON "outbox_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN ('INTEGRADOR', 'FUNCIONARIO')
    AND "target_system" = 'XEQMATE'
  );

-- ===========================================================================
-- 7. Índices únicos parciais aditivos (Fatias 1.3 e 1.4 — zero duplicatas verificadas)
-- ===========================================================================
CREATE UNIQUE INDEX IF NOT EXISTS "charges_active_account_period_split_uidx"
  ON "charges" ("consumer_account_id", "period", "split")
  WHERE "deleted_at" IS NULL
    AND "status" IN ('EMITIDA', 'VENCIDA')
    AND "channel" <> 'INTEGRADOR_ASAAS';

CREATE UNIQUE INDEX IF NOT EXISTS "access_blocks_open_scope_uidx"
  ON "access_blocks" (
    "organization_id",
    "scope",
    COALESCE("consumer_account_id", '00000000-0000-0000-0000-000000000000'::uuid)
  )
  WHERE "ended_at" IS NULL;


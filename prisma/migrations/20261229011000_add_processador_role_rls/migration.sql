-- Perfil PROCESSADOR (XEQMATE): enum, isolamento RLS de privilégio mínimo e
-- funções SQL com projeção física estrita (zero PII, zero valores financeiros).

ALTER TYPE "user_role" ADD VALUE IF NOT EXISTS 'PROCESSADOR';

-- 1. Permite INSERT em audit_logs pelo escopo PROCESSADOR (trilha de toggle de sinal).
DROP POLICY IF EXISTS "audit_logs_append" ON "audit_logs";
CREATE POLICY "audit_logs_append" ON "audit_logs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'CONSUMIDOR', 'PROCESSADOR', 'AUTH', 'SYSTEM'
    )
  );

-- 2. Permite INSERT restrito em outbox_events apenas para target_system = 'XEQMATE'.
DROP POLICY IF EXISTS "outbox_events_processador_insert" ON "outbox_events";
CREATE POLICY "outbox_events_processador_insert" ON "outbox_events"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'PROCESSADOR'
    AND "target_system" = 'XEQMATE'
  );

-- 3. Defesa em profundidade nas notificações: exclui ESTOQUISTA e PROCESSADOR.
CREATE OR REPLACE FUNCTION public.emit_notification_in_tx(
  p_target_org_id UUID,
  p_kind notification_kind,
  p_category notification_category,
  p_type notification_type,
  p_title VARCHAR(160),
  p_body VARCHAR(300),
  p_href VARCHAR(240),
  p_entity_type VARCHAR(60),
  p_entity_id UUID,
  p_dedupe_key VARCHAR(180),
  p_group_count INTEGER,
  p_actor_id UUID,
  p_allowed_roles user_role[]
)
RETURNS UUID
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_resolved_org_id UUID := p_target_org_id;
  v_notification_id UUID;
BEGIN
  IF v_prev_scope NOT IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM') THEN
    RETURN NULL;
  END IF;

  IF p_allowed_roles IS NULL OR array_length(p_allowed_roles, 1) IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    IF v_resolved_org_id IS NULL THEN
      SELECT o."id"
      INTO v_resolved_org_id
      FROM "organizations" o
      WHERE o."kind" = 'OPERADORA' AND o."deleted_at" IS NULL
      ORDER BY o."created_at" ASC
      LIMIT 1;
    END IF;

    IF v_resolved_org_id IS NULL THEN
      PERFORM set_config('app.current_scope', v_prev_scope, true);
      RETURN NULL;
    END IF;

    INSERT INTO "notifications" (
      "organization_id", "kind", "category", "type", "title", "body", "href",
      "entity_type", "entity_id", "dedupe_key", "group_count", "actor_id", "updated_at"
    )
    VALUES (
      v_resolved_org_id, p_kind, p_category, p_type, p_title, p_body, p_href,
      p_entity_type, p_entity_id, p_dedupe_key, GREATEST(COALESCE(p_group_count, 1), 1), p_actor_id, CURRENT_TIMESTAMP
    )
    ON CONFLICT ("organization_id", "dedupe_key") WHERE "resolved_at" IS NULL
    DO UPDATE SET
      "title" = EXCLUDED."title",
      "body" = EXCLUDED."body",
      "href" = EXCLUDED."href",
      "group_count" = EXCLUDED."group_count",
      "updated_at" = CURRENT_TIMESTAMP
    RETURNING "id" INTO v_notification_id;

    INSERT INTO "notification_recipients" ("notification_id", "organization_id", "user_id")
    SELECT v_notification_id, v_resolved_org_id, u."id"
    FROM "users" u
    WHERE u."organization_id" = v_resolved_org_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role" = ANY(p_allowed_roles)
      AND u."role"::text NOT IN ('ESTOQUISTA', 'PROCESSADOR')
      AND (p_actor_id IS NULL OR u."id" <> p_actor_id)
      AND (
        p_kind = 'PENDENCIA'
        OR NOT EXISTS (
          SELECT 1 FROM "notification_preferences" np
          WHERE np."user_id" = u."id"
            AND np."notification_type" = p_type
            AND np."muted" = true
        )
      )
    ON CONFLICT ("notification_id", "user_id") DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
  RETURN v_notification_id;
END;
$$;

-- 4. Função SQL controlada: lista clientes com projeção operacional mínima para PROCESSADOR.
-- Omite fisicamente CPF/CNPJ, e-mail, telefone, endereço, Asaas e valores em R$.
CREATE OR REPLACE FUNCTION public.list_processor_signal_accounts(
  p_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
  consumer_account_id UUID,
  account_name VARCHAR(160),
  organization_id UUID,
  integrator_name VARCHAR(160),
  active_license_count INTEGER,
  has_open_block BOOLEAN,
  latest_event_type VARCHAR(80),
  latest_pulse_at TIMESTAMPTZ(3),
  latest_trigger TEXT
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
  v_safe_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 100), 1), 200);
BEGIN
  IF v_prev_scope <> 'PROCESSADOR' OR v_actor_id IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE u."id" = v_actor_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role"::text = 'PROCESSADOR'
  ) THEN
    RETURN;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    RETURN QUERY
    SELECT
      ca."id" AS consumer_account_id,
      ca."name" AS account_name,
      ca."organization_id",
      COALESCE(org."name", 'Integrador'::varchar(160)) AS integrator_name,
      COALESCE((
        SELECT COUNT(*)::integer
        FROM "contract_items" ci
        WHERE ci."consumer_account_id" = ca."id"
          AND ci."deleted_at" IS NULL
          AND ci."status" = 'LIGADO'
          AND ci."activation_status" = 'ATIVO'
      ), 0) AS active_license_count,
      (
        EXISTS (
          SELECT 1 FROM "access_blocks" ab
          WHERE ab."organization_id" = ca."organization_id"
            AND ab."ended_at" IS NULL
            AND (ab."scope" = 'INTEGRADOR' OR (ab."scope" = 'CONTA' AND ab."consumer_account_id" = ca."id"))
        )
        OR EXISTS (
          SELECT 1
          FROM "comodato_installments" cinst
          INNER JOIN "comodato_charges" cc ON cc."id" = cinst."comodato_charge_id"
          WHERE cinst."organization_id" = ca."organization_id"
            AND cinst."status" = 'VENCIDA'
            AND cc."deleted_at" IS NULL
            AND cc."consumer_account_id" = ca."id"
        )
      ) AS has_open_block,
      ev."event_type" AS latest_event_type,
      ev."created_at" AS latest_pulse_at,
      ev."trigger_name" AS latest_trigger
    FROM "consumer_accounts" ca
    LEFT JOIN "organizations" org ON org."id" = ca."organization_id"
    LEFT JOIN LATERAL (
      SELECT
        oe."event_type",
        oe."created_at",
        oe."payload"->>'trigger' AS trigger_name
      FROM "outbox_events" oe
      WHERE oe."target_system" = 'XEQMATE'
        AND oe."payload"->'target'->>'consumerAccountId' = ca."id"::text
      ORDER BY oe."created_at" DESC
      LIMIT 1
    ) ev ON true
    WHERE ca."deleted_at" IS NULL
    ORDER BY ca."name" ASC
    LIMIT v_safe_limit;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- 5. Função SQL controlada: contexto mínimo de itens ativos de uma conta para emitir sinal XEQMATE.
CREATE OR REPLACE FUNCTION public.list_processor_account_active_items(
  p_consumer_account_id UUID
)
RETURNS TABLE (
  contract_item_id UUID,
  organization_id UUID,
  consumer_account_id UUID,
  account_name VARCHAR(160),
  serial_number VARCHAR(100),
  is_third_party_hardware BOOLEAN,
  product_code VARCHAR(40),
  product_is_hardware BOOLEAN,
  parent_serial_number VARCHAR(100),
  parent_is_third_party BOOLEAN,
  parent_product_code VARCHAR(40),
  has_open_block BOOLEAN
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
BEGIN
  IF v_prev_scope <> 'PROCESSADOR' OR v_actor_id IS NULL OR p_consumer_account_id IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE u."id" = v_actor_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role"::text = 'PROCESSADOR'
  ) THEN
    RETURN;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    RETURN QUERY
    SELECT
      ci."id" AS contract_item_id,
      ca."organization_id",
      ca."id" AS consumer_account_id,
      ca."name" AS account_name,
      ci."serial_number",
      ci."is_third_party_hardware",
      p."code" AS product_code,
      COALESCE(p."is_hardware", false) AS product_is_hardware,
      parent_ci."serial_number" AS parent_serial_number,
      COALESCE(parent_ci."is_third_party_hardware", false) AS parent_is_third_party,
      parent_p."code" AS parent_product_code,
      (
        EXISTS (
          SELECT 1 FROM "access_blocks" ab
          WHERE ab."organization_id" = ca."organization_id"
            AND ab."ended_at" IS NULL
            AND (ab."scope" = 'INTEGRADOR' OR (ab."scope" = 'CONTA' AND ab."consumer_account_id" = ca."id"))
        )
        OR EXISTS (
          SELECT 1
          FROM "comodato_installments" cinst
          INNER JOIN "comodato_charges" cc ON cc."id" = cinst."comodato_charge_id"
          WHERE cinst."organization_id" = ca."organization_id"
            AND cinst."status" = 'VENCIDA'
            AND cc."deleted_at" IS NULL
            AND cc."consumer_account_id" = ca."id"
        )
      ) AS has_open_block
    FROM "consumer_accounts" ca
    INNER JOIN "contract_items" ci
      ON ci."consumer_account_id" = ca."id"
      AND ci."deleted_at" IS NULL
      AND ci."status" = 'LIGADO'
      AND ci."activation_status" = 'ATIVO'
    LEFT JOIN "products" p ON p."id" = ci."product_id"
    LEFT JOIN "contract_items" parent_ci ON parent_ci."id" = ci."parent_item_id"
    LEFT JOIN "products" parent_p ON parent_p."id" = parent_ci."product_id"
    WHERE ca."id" = p_consumer_account_id
      AND ca."deleted_at" IS NULL
    ORDER BY ci."created_at" ASC;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- 6. Função SQL controlada: feed dos últimos sinais XEQMATE para o PROCESSADOR.
CREATE OR REPLACE FUNCTION public.list_processor_outbox_signals(
  p_limit INTEGER DEFAULT 30
)
RETURNS TABLE (
  id UUID,
  event_type VARCHAR(80),
  status outbox_status,
  created_at TIMESTAMPTZ(3),
  payload JSONB
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
  v_safe_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 30), 1), 100);
BEGIN
  IF v_prev_scope <> 'PROCESSADOR' OR v_actor_id IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE u."id" = v_actor_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role"::text = 'PROCESSADOR'
  ) THEN
    RETURN;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    RETURN QUERY
    SELECT
      oe."id",
      oe."event_type",
      oe."status",
      oe."created_at",
      oe."payload"::jsonb
    FROM "outbox_events" oe
    WHERE oe."target_system" = 'XEQMATE'
    ORDER BY oe."created_at" DESC
    LIMIT v_safe_limit;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- Revogação defensiva para ambientes com roles PostgREST (Supabase).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_signal_accounts(INTEGER) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_account_active_items(UUID) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_outbox_signals(INTEGER) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_signal_accounts(INTEGER) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_account_active_items(UUID) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_outbox_signals(INTEGER) FROM authenticated';
  END IF;
END;
$$;

-- Onda P1 (F-05, F-06, F-07):
-- 1. Projeção física de equipamentos/serviços por conta para o PROCESSADOR (zero PII, zero R$).
-- 2. Permite que o escopo PROCESSADOR emita notificações in-app de handoff ao Integrador.

CREATE OR REPLACE FUNCTION public.list_processor_account_items_overview(
  p_account_ids UUID[]
)
RETURNS TABLE (
  consumer_account_id UUID,
  contract_item_id UUID,
  serial_number VARCHAR(100),
  product_code VARCHAR(40),
  product_name VARCHAR(160),
  is_hardware BOOLEAN,
  is_third_party_hardware BOOLEAN,
  activation_status activation_status,
  status asset_license_status,
  has_gps_anchor BOOLEAN,
  needs_signal_release BOOLEAN
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
BEGIN
  IF v_prev_scope <> 'PROCESSADOR' OR v_actor_id IS NULL THEN
    RETURN;
  END IF;

  IF p_account_ids IS NULL OR array_length(p_account_ids, 1) IS NULL THEN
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
      ci."consumer_account_id",
      ci."id" AS contract_item_id,
      COALESCE(ci."serial_number", parent_ci."serial_number") AS serial_number,
      COALESCE(p."code", CASE WHEN ci."is_third_party_hardware" THEN 'TERCEIRO'::varchar(40) ELSE 'N/A'::varchar(40) END) AS product_code,
      COALESCE(p."name", ci."third_party_name", ci."description")::varchar(160) AS product_name,
      (COALESCE(p."is_hardware", false) OR ci."is_third_party_hardware") AS is_hardware,
      ci."is_third_party_hardware",
      ci."activation_status",
      ci."status",
      (
        (ci."latitude" IS NOT NULL AND ci."longitude" IS NOT NULL)
        OR (loc."latitude" IS NOT NULL AND loc."longitude" IS NOT NULL)
        OR (parent_ci."latitude" IS NOT NULL AND parent_ci."longitude" IS NOT NULL)
        OR (parent_loc."latitude" IS NOT NULL AND parent_loc."longitude" IS NOT NULL)
      ) AS has_gps_anchor,
      (
        ci."status" = 'LIGADO'
        AND ci."activation_status" = 'ATIVO'
        AND NOT COALESCE(item_rel."is_released", false)
      ) AS needs_signal_release
    FROM "contract_items" ci
    LEFT JOIN "products" p ON p."id" = ci."product_id"
    LEFT JOIN "installation_points" ip ON ip."id" = ci."installation_point_id"
    LEFT JOIN "installation_locations" loc ON loc."id" = ip."location_id"
    LEFT JOIN "contract_items" parent_ci ON parent_ci."id" = ci."parent_item_id"
    LEFT JOIN "installation_points" parent_ip ON parent_ip."id" = parent_ci."installation_point_id"
    LEFT JOIN "installation_locations" parent_loc ON parent_loc."id" = parent_ip."location_id"
    LEFT JOIN LATERAL (
      SELECT (oe."event_type" = 'LICENSE_GRANTED') AS is_released
      FROM "outbox_events" oe
      WHERE oe."target_system" = 'XEQMATE'
        AND oe."payload"->'target'->>'contractItemId' = ci."id"::text
        AND (
          oe."event_type" = 'LICENSE_REVOKED'
          OR (
            oe."event_type" = 'LICENSE_GRANTED'
            AND oe."payload"->>'trigger' IN ('PROCESSOR_SIMULATED_RELEASE', 'SUPPORT_SIMULATED_RELEASE')
          )
        )
      ORDER BY oe."created_at" DESC, oe."id" DESC
      LIMIT 1
    ) item_rel ON true
    WHERE ci."deleted_at" IS NULL
      AND ci."status" = 'LIGADO'
      AND ci."consumer_account_id" = ANY(p_account_ids)
    ORDER BY ci."consumer_account_id" ASC, (COALESCE(p."is_hardware", false) OR ci."is_third_party_hardware") DESC, ci."created_at" ASC;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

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
  IF v_prev_scope NOT IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'PROCESSADOR', 'SYSTEM') THEN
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

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_account_items_overview(UUID[]) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_account_items_overview(UUID[]) FROM authenticated';
  END IF;
END;
$$;

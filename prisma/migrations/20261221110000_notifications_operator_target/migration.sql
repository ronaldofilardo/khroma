-- Fatia 2: permite target_org_id NULL (resolve para organização OPERADORA/SUPORTE)
-- nas funções emit_notification_in_tx e resolve_notifications_in_tx.
-- Compatível com FORCE ROW LEVEL SECURITY sem depender de BYPASSRLS.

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
      AND u."role" <> 'ESTOQUISTA'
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

CREATE OR REPLACE FUNCTION public.resolve_notifications_in_tx(
  p_target_org_id UUID,
  p_dedupe_key VARCHAR(180),
  p_resolved_by UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_resolved_org_id UUID := p_target_org_id;
  v_updated INTEGER := 0;
BEGIN
  IF v_prev_scope NOT IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM') THEN
    RETURN 0;
  END IF;

  IF p_dedupe_key IS NULL OR btrim(p_dedupe_key) = '' THEN
    RETURN 0;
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
      RETURN 0;
    END IF;

    UPDATE "notifications"
    SET
      "resolved_at" = CURRENT_TIMESTAMP,
      "resolved_by" = p_resolved_by,
      "updated_at" = CURRENT_TIMESTAMP
    WHERE "organization_id" = v_resolved_org_id
      AND "dedupe_key" = p_dedupe_key
      AND "resolved_at" IS NULL;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
  RETURN v_updated;
END;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.emit_notification_in_tx(UUID, notification_kind, notification_category, notification_type, VARCHAR, VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, INTEGER, UUID, user_role[]) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.resolve_notifications_in_tx(UUID, VARCHAR, UUID) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.emit_notification_in_tx(UUID, notification_kind, notification_category, notification_type, VARCHAR, VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, INTEGER, UUID, user_role[]) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.resolve_notifications_in_tx(UUID, VARCHAR, UUID) FROM authenticated';
  END IF;
END;
$$;

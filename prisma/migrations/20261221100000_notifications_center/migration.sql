-- Fatia 1: Central de Notificações in-app (Pendências e Avisos).
-- Compatível com FORCE ROW LEVEL SECURITY sem depender de BYPASSRLS.
-- ESTOQUISTA e consumidor final ficam fora da central (RBAC + catálogo de domínio).

CREATE TYPE "notification_kind" AS ENUM ('PENDENCIA', 'AVISO');

CREATE TYPE "notification_category" AS ENUM (
  'ESTOQUE',
  'LICENCA',
  'LEADS',
  'FINANCEIRO',
  'LOCALIZACAO',
  'CONTA'
);

CREATE TYPE "notification_type" AS ENUM (
  'FIRST_LICENSE_BOLETO_REQUESTED',
  'FIRST_LICENSE_PAYMENT_REPORTED',
  'COMODATO_PAYMENT_REPORTED',
  'EQUIPMENT_REQUEST_CENTRAL',
  'EQUIPMENT_REQUEST_ESCALATED',
  'CLOSING_DISPUTE_OPENED',
  'LEAD_UNROUTED',
  'CLOSING_OVERDUE_BLOCKED',
  'ASAAS_EVENT_ANOMALY',
  'EQUIPMENT_RMA_OPENED',
  'LOCATION_SLA_EXPIRED',
  'EQUIPMENT_REQUEST_DISTRIBUTOR',
  'EQUIPMENT_DISPATCHED_GESTOR',
  'EQUIPMENT_REQUEST_UPDATED',
  'EQUIPMENT_RECEIPT_CONFIRMED',
  'COMODATO_WITHDRAWAL_STARTED',
  'LEAD_ASSIGNED_GESTOR',
  'INTEGRATOR_OVERDUE_BRACKET',
  'INTEGRATOR_ACCESS_CHANGED',
  'CONSUMER_DELINQUENCY_ALERT',
  'PORTFOLIO_LINK_CHANGED',
  'EQUIPMENT_DISPATCHED_INTEGRATOR',
  'LEAD_ASSIGNED_INTEGRATOR',
  'FIRST_LICENSE_BOLETO_SENT',
  'PAYMENT_CONFIRMED',
  'EQUIPMENT_PENDING_LOCATION',
  'LICENSE_STATUS_CHANGED',
  'CLOSING_REPORT_EMITTED',
  'CLOSING_DEADLINE_SOON',
  'CLOSING_OVERDUE_OR_BLOCKED',
  'CLOSING_DISPUTE_RESOLVED',
  'INTEGRATOR_ASAAS_PAID',
  'INTEGRATOR_ASAAS_PENDING_LINK',
  'INTEGRATOR_ASAAS_ERROR',
  'COMODATO_WITHDRAWAL_PENDING',
  'EQUIPMENT_AWAITING_INSTALL',
  'LOCATION_VALIDATION_DUE',
  'LEGAL_ACCEPTANCE_PENDING',
  'ACCOUNT_STATUS_CHANGED'
);

CREATE TABLE "notifications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "kind" "notification_kind" NOT NULL,
  "category" "notification_category" NOT NULL,
  "type" "notification_type" NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "body" VARCHAR(300) NOT NULL,
  "href" VARCHAR(240) NOT NULL,
  "entity_type" VARCHAR(60) NOT NULL,
  "entity_id" UUID,
  "dedupe_key" VARCHAR(180) NOT NULL,
  "group_count" INTEGER NOT NULL DEFAULT 1,
  "actor_id" UUID,
  "resolved_at" TIMESTAMPTZ(3),
  "resolved_by" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_recipients" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "notification_id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "read_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "notification_recipients_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_recipients_notification_id_fkey"
    FOREIGN KEY ("notification_id") REFERENCES "notifications"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "notification_recipients_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "notification_preferences" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "notification_type" "notification_type" NOT NULL,
  "muted" BOOLEAN NOT NULL DEFAULT true,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_preferences_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "notifications_open_dedupe_uidx"
  ON "notifications" ("organization_id", "dedupe_key")
  WHERE "resolved_at" IS NULL;

CREATE INDEX "notifications_organization_id_kind_resolved_at_created_at_idx"
  ON "notifications"("organization_id", "kind", "resolved_at", "created_at");

CREATE INDEX "notifications_entity_type_entity_id_idx"
  ON "notifications"("entity_type", "entity_id");

CREATE UNIQUE INDEX "notification_recipients_notification_id_user_id_key"
  ON "notification_recipients"("notification_id", "user_id");

CREATE INDEX "notification_recipients_user_id_read_at_created_at_idx"
  ON "notification_recipients"("user_id", "read_at", "created_at");

CREATE UNIQUE INDEX "notification_preferences_user_id_notification_type_key"
  ON "notification_preferences"("user_id", "notification_type");

-- ---------------------------------------------------------------------------
-- Row Level Security (R-24, R-39, F39): isolamento estrito por user_id
-- evitando colisão de app.current_scope entre ESTOQUISTA/COORDENADOR/FUNCIONARIO.
-- ---------------------------------------------------------------------------

ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;

ALTER TABLE "notification_recipients" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notification_recipients" FORCE ROW LEVEL SECURITY;

ALTER TABLE "notification_preferences" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notification_preferences" FORCE ROW LEVEL SECURITY;

CREATE POLICY "notification_recipients_actor_read" ON "notification_recipients"
  AS PERMISSIVE FOR SELECT
  USING ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid);

CREATE POLICY "notification_recipients_actor_update" ON "notification_recipients"
  AS PERMISSIVE FOR UPDATE
  USING ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid)
  WITH CHECK ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid);

CREATE POLICY "notification_recipients_system_all" ON "notification_recipients"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "notification_preferences_actor_all" ON "notification_preferences"
  AS PERMISSIVE FOR ALL
  USING ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid)
  WITH CHECK ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid);

CREATE POLICY "notification_preferences_system_all" ON "notification_preferences"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "notifications_recipient_read" ON "notifications"
  AS PERMISSIVE FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "notification_recipients" nr
      WHERE nr."notification_id" = "notifications"."id"
        AND nr."user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
    )
  );

CREATE POLICY "notifications_system_all" ON "notifications"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- Leitura mínima em SYSTEM para resolução de destinatários cross-tenant sem BYPASSRLS.
CREATE POLICY "users_system_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "organizations_system_read" ON "organizations"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SYSTEM');

-- ---------------------------------------------------------------------------
-- Funções SQL cross-tenant (padrão f40_gestor_charge_health_fn).
-- ---------------------------------------------------------------------------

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
  v_notification_id UUID;
BEGIN
  IF v_prev_scope NOT IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM') THEN
    RETURN NULL;
  END IF;

  IF p_target_org_id IS NULL OR p_allowed_roles IS NULL OR array_length(p_allowed_roles, 1) IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    INSERT INTO "notifications" (
      "organization_id", "kind", "category", "type", "title", "body", "href",
      "entity_type", "entity_id", "dedupe_key", "group_count", "actor_id", "updated_at"
    )
    VALUES (
      p_target_org_id, p_kind, p_category, p_type, p_title, p_body, p_href,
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
    SELECT v_notification_id, p_target_org_id, u."id"
    FROM "users" u
    WHERE u."organization_id" = p_target_org_id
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
  v_updated INTEGER := 0;
BEGIN
  IF v_prev_scope NOT IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM') THEN
    RETURN 0;
  END IF;

  IF p_target_org_id IS NULL OR p_dedupe_key IS NULL OR btrim(p_dedupe_key) = '' THEN
    RETURN 0;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    UPDATE "notifications"
    SET
      "resolved_at" = CURRENT_TIMESTAMP,
      "resolved_by" = p_resolved_by,
      "updated_at" = CURRENT_TIMESTAMP
    WHERE "organization_id" = p_target_org_id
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

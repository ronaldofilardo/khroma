-- Onda P0 (F-02): separa revogação de item único (MANUALLY_DISABLED, SERVICE_REVOKED)
-- de corte de conta/integrador na projeção list_processor_signal_accounts.

DROP FUNCTION IF EXISTS public.list_processor_signal_accounts(INTEGER);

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
  latest_trigger TEXT,
  has_release_since_revoke BOOLEAN,
  has_financial_ok_since_revoke BOOLEAN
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
    WITH base AS (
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
        ev."trigger_name" AS latest_trigger,
        COALESCE(rel."is_release", false) AS has_release_since_revoke,
        COALESCE(fin."has_ok", false) AS has_financial_ok_since_revoke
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
          AND NOT (
            oe."event_type" = 'LICENSE_REVOKED'
            AND COALESCE(oe."payload"->>'trigger', '') IN ('MANUALLY_DISABLED', 'SERVICE_REVOKED')
          )
        ORDER BY oe."created_at" DESC, oe."id" DESC
        LIMIT 1
      ) ev ON true
      LEFT JOIN LATERAL (
        SELECT (oe."event_type" = 'LICENSE_GRANTED') AS is_release
        FROM "outbox_events" oe
        WHERE oe."target_system" = 'XEQMATE'
          AND oe."payload"->'target'->>'consumerAccountId' = ca."id"::text
          AND (
            (
              oe."event_type" = 'LICENSE_REVOKED'
              AND COALESCE(oe."payload"->>'trigger', '') NOT IN ('MANUALLY_DISABLED', 'SERVICE_REVOKED')
            )
            OR (
              oe."event_type" = 'LICENSE_GRANTED'
              AND oe."payload"->>'trigger' IN ('PROCESSOR_SIMULATED_RELEASE', 'SUPPORT_SIMULATED_RELEASE')
            )
          )
        ORDER BY oe."created_at" DESC, oe."id" DESC
        LIMIT 1
      ) rel ON true
      LEFT JOIN LATERAL (
        SELECT (oe."event_type" = 'LICENSE_GRANTED') AS has_ok
        FROM "outbox_events" oe
        WHERE oe."target_system" = 'XEQMATE'
          AND oe."payload"->'target'->>'consumerAccountId' = ca."id"::text
          AND (
            (
              oe."event_type" = 'LICENSE_REVOKED'
              AND COALESCE(oe."payload"->>'trigger', '') NOT IN ('MANUALLY_DISABLED', 'SERVICE_REVOKED')
            )
            OR (
              oe."event_type" = 'LICENSE_GRANTED'
              AND oe."payload"->>'trigger' IN (
                'LICENSE_ACTIVATED',
                'COMODATO_PAID',
                'CLOSING_SETTLED',
                'CLOSING_PARTIAL_SETTLED',
                'ACCESS_RELEASED'
              )
            )
          )
        ORDER BY oe."created_at" DESC, oe."id" DESC
        LIMIT 1
      ) fin ON true
      WHERE ca."deleted_at" IS NULL
    )
    SELECT *
    FROM base
    ORDER BY
      (
        base.active_license_count > 0
        AND NOT base.has_open_block
        AND COALESCE(base.latest_event_type, '') <> 'LICENSE_REVOKED'
        AND NOT base.has_release_since_revoke
        AND base.has_financial_ok_since_revoke
      ) DESC,
      base.account_name ASC
    LIMIT v_safe_limit;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- Revogação defensiva obrigatória após DROP/CREATE (PostgREST / Supabase).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_signal_accounts(INTEGER) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_processor_signal_accounts(INTEGER) FROM authenticated';
  END IF;
END;
$$;

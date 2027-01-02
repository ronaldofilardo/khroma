-- F44b: Corrige expressões GREATEST em consume_rate_limit_bucket e garante
-- search_path = pg_catalog, public, pg_temp nas funções/triggers que referenciam
-- relações/enums/sequências de public (preservando pg_catalog primeiro e pg_temp por último).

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
  v_window_end TIMESTAMPTZ(3) := v_now + (GREATEST(p_window_ms, 1000) || ' milliseconds')::INTERVAL;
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
      GREATEST(1, pg_catalog.ceil(EXTRACT(EPOCH FROM (v_ends_at - v_now)))::INTEGER);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, GREATEST(0, p_limit - v_hits), 0;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_rate_limit_bucket(character varying, integer, integer) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.next_equipment_request_code()
RETURNS VARCHAR(24)
LANGUAGE SQL
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT 'PED-' || pg_catalog.to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY') || '-' || pg_catalog.lpad(pg_catalog.nextval('public.equipment_request_code_seq'::regclass)::text, 5, '0');
$$;
REVOKE ALL ON FUNCTION public.next_equipment_request_code() FROM PUBLIC;

ALTER FUNCTION public.emit_notification_in_tx(uuid, notification_kind, notification_category, notification_type, character varying, character varying, character varying, character varying, uuid, character varying, integer, uuid, user_role[]) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.resolve_notifications_in_tx(uuid, character varying, uuid) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.list_gestor_charge_health(uuid[]) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.list_processor_account_active_items(uuid) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.list_processor_account_items_overview(uuid[]) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.list_processor_outbox_signals(integer) SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.list_processor_signal_accounts(integer) SET search_path = pg_catalog, public, pg_temp;

-- Phase 1 Security Closures (EGM Audit):
-- 1. Hardening SECURITY DEFINER search_path + REVOKE EXECUTE FROM PUBLIC.
-- 2. ENABLE + FORCE ROW LEVEL SECURITY on outbox_events (SYSTEM-only + SUPORTE SELECT for simulator)
--    and product_service_links (SUPORTE ALL, authenticated partners SELECT).

-- ---------------------------------------------------------------------------
-- 1. SECURITY DEFINER hardening
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_origin_equipment_request_requester(p_origin_request_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.equipment_requests parent
    WHERE parent.id = p_origin_request_id
      AND parent.requester_org_id::text = pg_catalog.current_setting('app.current_organization_id', true)
  );
$$;

REVOKE ALL ON FUNCTION public.is_origin_equipment_request_requester(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.emit_notification_in_tx(UUID, notification_kind, notification_category, notification_type, VARCHAR, VARCHAR, VARCHAR, VARCHAR, UUID, VARCHAR, INTEGER, UUID, user_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resolve_notifications_in_tx(UUID, VARCHAR, UUID) FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 2. RLS on outbox_events (parked: SYSTEM-only write/manage + SUPORTE read)
-- ---------------------------------------------------------------------------
ALTER TABLE public."outbox_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."outbox_events" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS outbox_events_system_all ON public."outbox_events";
CREATE POLICY outbox_events_system_all
  ON public."outbox_events"
  AS PERMISSIVE FOR ALL
  USING (pg_catalog.current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'SYSTEM');

DROP POLICY IF EXISTS outbox_events_suporte_read ON public."outbox_events";
CREATE POLICY outbox_events_suporte_read
  ON public."outbox_events"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'SUPORTE'
    AND EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid
        AND u.role = 'SUPORTE'
        AND u.status = 'ACTIVE'
        AND u.deleted_at IS NULL
    )
  );

-- ---------------------------------------------------------------------------
-- 3. RLS on product_service_links (aligned with catalog tables)
-- ---------------------------------------------------------------------------
ALTER TABLE public."product_service_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."product_service_links" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_service_links_suporte_all ON public."product_service_links";
CREATE POLICY product_service_links_suporte_all
  ON public."product_service_links"
  AS PERMISSIVE FOR ALL
  USING (pg_catalog.current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS product_service_links_partner_read ON public."product_service_links";
CREATE POLICY product_service_links_partner_read
  ON public."product_service_links"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN ('SUPORTE', 'GESTOR', 'INTEGRADOR', 'SYSTEM')
  );

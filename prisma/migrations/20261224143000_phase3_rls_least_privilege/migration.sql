-- Phase 3 RLS Least-Privilege Hardening (EGM Audit):
-- Replaces legacy FOR ALL *_tenant_isolation policies on high-blast-radius tables
-- (operational_fee_entries, access_blocks, users, organizations) with explicit
-- per-command policies, tightens audit_logs/consent_records INSERT checks, and
-- cleans up dead role names inside legal_documents app.current_scope predicates.
--
-- Note: Uses a SECURITY DEFINER helper with fixed search_path = pg_catalog, pg_temp
-- to avoid infinite RLS recursion when checking the actor's role on public.users.

-- ---------------------------------------------------------------------------
-- 1. Non-recursive helper: is the current actor an active GESTOR/INTEGRADOR
--    belonging to the target organization?
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_actor_is_org_admin(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.id = NULLIF(pg_catalog.current_setting('app.current_actor_id', true), '')::uuid
      AND u.organization_id = p_org_id
      AND u.role IN ('GESTOR', 'INTEGRADOR')
      AND u.status = 'ACTIVE'
      AND u.deleted_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION public.current_actor_is_org_admin(UUID) FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 2. operational_fee_entries: append-only ledger (no tenant UPDATE/DELETE)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "operational_fee_entries_tenant_isolation" ON "operational_fee_entries";

DROP POLICY IF EXISTS "operational_fee_entries_tenant_read" ON "operational_fee_entries";
CREATE POLICY "operational_fee_entries_tenant_read" ON "operational_fee_entries"
  AS PERMISSIVE FOR SELECT
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "operational_fee_entries_support_insert" ON "operational_fee_entries";
CREATE POLICY "operational_fee_entries_support_insert" ON "operational_fee_entries"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (pg_catalog.current_setting('app.current_scope', true) = 'SUPORTE');

-- ---------------------------------------------------------------------------
-- 3. access_blocks: tenant SELECT only (no tenant self-clear/DELETE)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "access_blocks_tenant_isolation" ON "access_blocks";

DROP POLICY IF EXISTS "access_blocks_tenant_read" ON "access_blocks";
CREATE POLICY "access_blocks_tenant_read" ON "access_blocks"
  AS PERMISSIVE FOR SELECT
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

-- ---------------------------------------------------------------------------
-- 4. users: replace FOR ALL tenant policy with command-scoped policies
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "users_tenant_isolation" ON "users";

DROP POLICY IF EXISTS "users_tenant_read" ON "users";
CREATE POLICY "users_tenant_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "users_tenant_insert" ON "users";
CREATE POLICY "users_tenant_insert" ON "users"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("organization_id")
  );

DROP POLICY IF EXISTS "users_tenant_update" ON "users";
CREATE POLICY "users_tenant_update" ON "users"
  AS PERMISSIVE FOR UPDATE
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("organization_id")
  )
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("organization_id")
  );

-- ---------------------------------------------------------------------------
-- 5. organizations: replace FOR ALL tenant policy with SELECT + admin UPDATE
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "organizations_tenant_isolation" ON "organizations";

DROP POLICY IF EXISTS "organizations_tenant_read" ON "organizations";
CREATE POLICY "organizations_tenant_read" ON "organizations"
  AS PERMISSIVE FOR SELECT
  USING ("id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "organizations_tenant_update" ON "organizations";
CREATE POLICY "organizations_tenant_update" ON "organizations"
  AS PERMISSIVE FOR UPDATE
  USING (
    "id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("id")
  )
  WITH CHECK (
    "id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_org_admin("id")
  );

-- ---------------------------------------------------------------------------
-- 6. audit_logs & consent_records: restrict INSERT to known scopes
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_append" ON "audit_logs";
CREATE POLICY "audit_logs_append" ON "audit_logs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'CONSUMIDOR', 'AUTH', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "consent_records_append" ON "consent_records";
CREATE POLICY "consent_records_append" ON "consent_records"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'CONSUMIDOR', 'AUTH', 'SYSTEM'
    )
  );

-- ---------------------------------------------------------------------------
-- 7. legal_documents & legal_document_versions: remove inert role names
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "legal_documents_authenticated_read" ON "legal_documents";
CREATE POLICY "legal_documents_authenticated_read" ON "legal_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'CONSUMIDOR', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "legal_document_versions_authenticated_read" ON "legal_document_versions";
CREATE POLICY "legal_document_versions_authenticated_read" ON "legal_document_versions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'INTEGRADOR', 'CONSUMIDOR', 'SYSTEM'
    )
  );

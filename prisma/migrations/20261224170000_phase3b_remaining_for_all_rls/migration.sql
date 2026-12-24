-- Phase 3b RLS Least-Privilege Hardening (final 4 legacy FOR ALL *_tenant_isolation policies):
-- - consumer_accounts: tenant SELECT (INTEGRADOR + FUNCIONARIO); INSERT/UPDATE/DELETE only active INTEGRADOR.
-- - contract_items: tenant SELECT + UPDATE (FUNCIONARIO needs UPDATE for location:checkin GPS hook);
--   INSERT/DELETE only active INTEGRADOR.
-- - charges / charge_items: ALL restricted to active INTEGRADOR (FUNCIONARIO has zero billing permissions).
-- Note: SUPORTE, GESTOR, and SYSTEM keep their existing dedicated policies intact.

CREATE OR REPLACE FUNCTION public.current_actor_is_integrator_owner(p_org_id UUID)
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
      AND u.role = 'INTEGRADOR'
      AND u.status = 'ACTIVE'
      AND u.deleted_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION public.current_actor_is_integrator_owner(UUID) FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 1. consumer_accounts
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "consumer_accounts_tenant_isolation" ON "consumer_accounts";

DROP POLICY IF EXISTS "consumer_accounts_tenant_read" ON "consumer_accounts";
CREATE POLICY "consumer_accounts_tenant_read" ON "consumer_accounts"
  AS PERMISSIVE FOR SELECT
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "consumer_accounts_integrator_insert" ON "consumer_accounts";
CREATE POLICY "consumer_accounts_integrator_insert" ON "consumer_accounts"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "consumer_accounts_integrator_update" ON "consumer_accounts";
CREATE POLICY "consumer_accounts_integrator_update" ON "consumer_accounts"
  AS PERMISSIVE FOR UPDATE
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  )
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "consumer_accounts_integrator_delete" ON "consumer_accounts";
CREATE POLICY "consumer_accounts_integrator_delete" ON "consumer_accounts"
  AS PERMISSIVE FOR DELETE
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- ---------------------------------------------------------------------------
-- 2. contract_items (UPDATE kept for tenant so FUNCIONARIO GPS check-in works)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "contract_items_tenant_isolation" ON "contract_items";

DROP POLICY IF EXISTS "contract_items_tenant_read" ON "contract_items";
CREATE POLICY "contract_items_tenant_read" ON "contract_items"
  AS PERMISSIVE FOR SELECT
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "contract_items_tenant_update" ON "contract_items";
CREATE POLICY "contract_items_tenant_update" ON "contract_items"
  AS PERMISSIVE FOR UPDATE
  USING ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid);

DROP POLICY IF EXISTS "contract_items_integrator_insert" ON "contract_items";
CREATE POLICY "contract_items_integrator_insert" ON "contract_items"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

DROP POLICY IF EXISTS "contract_items_integrator_delete" ON "contract_items";
CREATE POLICY "contract_items_integrator_delete" ON "contract_items"
  AS PERMISSIVE FOR DELETE
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- ---------------------------------------------------------------------------
-- 3. charges (INTEGRADOR only — FUNCIONARIO has zero billing permissions)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "charges_tenant_isolation" ON "charges";

DROP POLICY IF EXISTS "charges_integrator_all" ON "charges";
CREATE POLICY "charges_integrator_all" ON "charges"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  )
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

-- ---------------------------------------------------------------------------
-- 4. charge_items (INTEGRADOR only — FUNCIONARIO has zero billing permissions)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "charge_items_tenant_isolation" ON "charge_items";

DROP POLICY IF EXISTS "charge_items_integrator_all" ON "charge_items";
CREATE POLICY "charge_items_integrator_all" ON "charge_items"
  AS PERMISSIVE FOR ALL
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  )
  WITH CHECK (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    AND public.current_actor_is_integrator_owner("organization_id")
  );

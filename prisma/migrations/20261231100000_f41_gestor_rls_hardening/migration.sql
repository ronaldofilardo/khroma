-- Fatia 1 (F41 — EGM P0): Blindagem de Banco & RLS para GESTOR / COORDENADOR.
-- Corrige S1.1, S1.3, S1.4, S1.5, S1.6 e S2.6:
--   - S1.1: users_manager_portfolio_insert (cadastro de INTEGRADOR pelo GESTOR).
--   - S1.3: policies de comodato passam a validar organizations.manager_id ao vivo
--           (sem depender de manager_id denormalizado após transferência de carteira),
--           incluindo comodato_withdrawals_gestor_update e preservando ramo INTEGRADOR
--           em comodato_charge_inventories_tenant_select.
--   - S1.4: SELECT de carteira em equipment_requests, equipment_request_fulfillments,
--           equipment_movements, equipment_dispatch_documents e equipment_batches.
--   - S1.5: restaura COORDENADOR em legal_documents, legal_document_versions e
--           audit_logs_append (preservando os 8 escopos incluindo PROCESSADOR),
--           e adiciona SELECT/UPDATE (revogação) de sessions da própria equipe.
--   - S1.6: SELECT/DELETE de integrator_asaas_customers para GESTOR da carteira.
--   - S2.6: elimina FOR ALL em organizations, equipment_inventories e
--           integrator_asaas_accounts; adiciona trigger de coluna em contract_items
--           restringindo UPDATE do GESTOR ao desligamento de devolução.

-- ---------------------------------------------------------------------------
-- 1. S1.1 — users: GESTOR pode inserir INTEGRADOR em org PARCEIRA da carteira
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "users_manager_portfolio_insert" ON "users";
CREATE POLICY "users_manager_portfolio_insert" ON "users"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "role"::text = 'INTEGRADOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."kind"::text = 'PARCEIRA'
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 2. S1.3 — comodato_*: checagem ao vivo em organizations.manager_id
-- ---------------------------------------------------------------------------
-- 2a. comodato_charges
DROP POLICY IF EXISTS "comodato_charges_tenant_select" ON "comodato_charges";
CREATE POLICY "comodato_charges_tenant_select" ON "comodato_charges"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    OR (
      pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
      AND EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "comodato_charges"."organization_id"
          AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
      )
    )
  );

DROP POLICY IF EXISTS "comodato_charges_gestor_insert" ON "comodato_charges";
CREATE POLICY "comodato_charges_gestor_insert" ON "comodato_charges"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_charges"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "comodato_charges_gestor_update" ON "comodato_charges";
CREATE POLICY "comodato_charges_gestor_update" ON "comodato_charges"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_charges"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_charges"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 2b. comodato_installments
DROP POLICY IF EXISTS "comodato_installments_tenant_select" ON "comodato_installments";
CREATE POLICY "comodato_installments_tenant_select" ON "comodato_installments"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    OR (
      pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
      AND EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "comodato_installments"."organization_id"
          AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
      )
    )
  );

DROP POLICY IF EXISTS "comodato_installments_gestor_insert" ON "comodato_installments";
CREATE POLICY "comodato_installments_gestor_insert" ON "comodato_installments"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_installments"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "comodato_installments_gestor_update" ON "comodato_installments";
CREATE POLICY "comodato_installments_gestor_update" ON "comodato_installments"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_installments"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_installments"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 2c. comodato_charge_inventories (preserva ramo INTEGRADOR e substitui FOR ALL)
DROP POLICY IF EXISTS "comodato_charge_inventories_tenant_select" ON "comodato_charge_inventories";
CREATE POLICY "comodato_charge_inventories_tenant_select" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND (
          cc."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
          OR (
            pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
            AND EXISTS (
              SELECT 1 FROM "organizations" o
              WHERE o."id" = cc."organization_id"
                AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
            )
          )
        )
    )
  );

DROP POLICY IF EXISTS "comodato_charge_inventories_gestor_write" ON "comodato_charge_inventories";

DROP POLICY IF EXISTS "comodato_charge_inventories_gestor_insert" ON "comodato_charge_inventories";
CREATE POLICY "comodato_charge_inventories_gestor_insert" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      JOIN "organizations" o ON o."id" = cc."organization_id"
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "comodato_charge_inventories_gestor_update" ON "comodato_charge_inventories";
CREATE POLICY "comodato_charge_inventories_gestor_update" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      JOIN "organizations" o ON o."id" = cc."organization_id"
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      JOIN "organizations" o ON o."id" = cc."organization_id"
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "comodato_charge_inventories_gestor_delete" ON "comodato_charge_inventories";
CREATE POLICY "comodato_charge_inventories_gestor_delete" ON "comodato_charge_inventories"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "comodato_charges" cc
      JOIN "organizations" o ON o."id" = cc."organization_id"
      WHERE cc."id" = "comodato_charge_inventories"."comodato_charge_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 2d. comodato_withdrawals (SELECT + UPDATE com manager_id ao vivo)
DROP POLICY IF EXISTS "comodato_withdrawals_gestor_read" ON "comodato_withdrawals";
CREATE POLICY "comodato_withdrawals_gestor_read" ON "comodato_withdrawals"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_withdrawals"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "comodato_withdrawals_gestor_update" ON "comodato_withdrawals";
CREATE POLICY "comodato_withdrawals_gestor_update" ON "comodato_withdrawals"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_withdrawals"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "comodato_withdrawals"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 3. S1.4 — SELECT de carteira em equipamentos para todo GESTOR
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "equipment_requests_gestor_portfolio_select" ON "equipment_requests";
CREATE POLICY "equipment_requests_gestor_portfolio_select" ON "equipment_requests"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "equipment_requests"."requester_org_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "equipment_request_fulfillments_gestor_portfolio_select" ON "equipment_request_fulfillments";
CREATE POLICY "equipment_request_fulfillments_gestor_portfolio_select" ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "equipment_requests" r
      JOIN "organizations" o ON o."id" = r."requester_org_id"
      WHERE r."id" = "equipment_request_fulfillments"."request_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "equipment_movements_gestor_portfolio_select" ON "equipment_movements";
CREATE POLICY "equipment_movements_gestor_portfolio_select" ON "equipment_movements"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE (
        o."id" = "equipment_movements"."from_org_id"
        OR o."id" = "equipment_movements"."to_org_id"
      )
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "equipment_dispatch_documents_gestor_portfolio_select" ON "equipment_dispatch_documents";
CREATE POLICY "equipment_dispatch_documents_gestor_portfolio_select" ON "equipment_dispatch_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE (
        o."id" = "equipment_dispatch_documents"."issuer_org_id"
        OR o."id" = "equipment_dispatch_documents"."recipient_org_id"
      )
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "equipment_batches_gestor_read" ON "equipment_batches";
CREATE POLICY "equipment_batches_gestor_read" ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "equipment_inventories" ei
      WHERE ei."batch_id" = "equipment_batches"."id"
        AND (
          ei."distributor_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
          OR EXISTS (
            SELECT 1 FROM "organizations" o
            WHERE o."id" = ei."assigned_org_id"
              AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
          )
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 4. S1.5 — COORDENADOR em RLS + revogação de sessions da própria equipe
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "legal_documents_authenticated_read" ON "legal_documents";
CREATE POLICY "legal_documents_authenticated_read" ON "legal_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'CONSUMIDOR', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "legal_document_versions_authenticated_read" ON "legal_document_versions";
CREATE POLICY "legal_document_versions_authenticated_read" ON "legal_document_versions"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'CONSUMIDOR', 'SYSTEM'
    )
  );

-- Preserva os 8 escopos (incluindo PROCESSADOR da migration 20261229011000).
DROP POLICY IF EXISTS "audit_logs_append" ON "audit_logs";
CREATE POLICY "audit_logs_append" ON "audit_logs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'CONSUMIDOR', 'PROCESSADOR', 'AUTH', 'SYSTEM'
    )
  );

DROP POLICY IF EXISTS "sessions_org_admin_team_read" ON "sessions";
CREATE POLICY "sessions_org_admin_team_read" ON "sessions"
  AS PERMISSIVE FOR SELECT
  USING (
    public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = "sessions"."user_id"
        AND u."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND (
          (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND u."role"::text = 'COORDENADOR')
          OR (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND u."role"::text = 'FUNCIONARIO')
        )
    )
  );

DROP POLICY IF EXISTS "sessions_org_admin_team_revoke" ON "sessions";
CREATE POLICY "sessions_org_admin_team_revoke" ON "sessions"
  AS PERMISSIVE FOR UPDATE
  USING (
    public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = "sessions"."user_id"
        AND u."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND (
          (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND u."role"::text = 'COORDENADOR')
          OR (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND u."role"::text = 'FUNCIONARIO')
        )
    )
  )
  WITH CHECK (
    public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "revoked_at" IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM "users" u
      WHERE u."id" = "sessions"."user_id"
        AND u."organization_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
        AND (
          (pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' AND u."role"::text = 'COORDENADOR')
          OR (pg_catalog.current_setting('app.current_scope', true) = 'INTEGRADOR' AND u."role"::text = 'FUNCIONARIO')
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 5. S1.6 — integrator_asaas_customers: SELECT e DELETE para GESTOR da carteira
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "integrator_asaas_customers_gestor_portfolio_select" ON "integrator_asaas_customers";
CREATE POLICY "integrator_asaas_customers_gestor_portfolio_select" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_customers"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "integrator_asaas_customers_gestor_portfolio_delete" ON "integrator_asaas_customers";
CREATE POLICY "integrator_asaas_customers_gestor_portfolio_delete" ON "integrator_asaas_customers"
  AS PERMISSIVE FOR DELETE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_customers"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 6. S2.6 — Eliminar FOR ALL + trigger de coluna em contract_items
-- ---------------------------------------------------------------------------
-- 6a. organizations (sem DELETE para GESTOR)
DROP POLICY IF EXISTS "organizations_manager_portfolio" ON "organizations";

DROP POLICY IF EXISTS "organizations_manager_portfolio_select" ON "organizations";
CREATE POLICY "organizations_manager_portfolio_select" ON "organizations"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "organizations_manager_portfolio_insert" ON "organizations";
CREATE POLICY "organizations_manager_portfolio_insert" ON "organizations"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "kind"::text = 'PARCEIRA'
    AND "manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "organizations_manager_portfolio_update" ON "organizations";
CREATE POLICY "organizations_manager_portfolio_update" ON "organizations"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "kind"::text = 'PARCEIRA'
    AND "manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "kind"::text = 'PARCEIRA'
    AND "manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

-- 6b. equipment_inventories (somente SELECT e UPDATE; sem INSERT/DELETE)
DROP POLICY IF EXISTS "equipment_inventories_gestor_isolation" ON "equipment_inventories";

DROP POLICY IF EXISTS "equipment_inventories_gestor_distributor_select" ON "equipment_inventories";
CREATE POLICY "equipment_inventories_gestor_distributor_select" ON "equipment_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND "distributor_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "equipment_inventories_gestor_distributor_update" ON "equipment_inventories";
CREATE POLICY "equipment_inventories_gestor_distributor_update" ON "equipment_inventories"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "distributor_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND "distributor_org_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
  );

-- 6c. integrator_asaas_accounts (SELECT, INSERT, UPDATE; sem DELETE)
DROP POLICY IF EXISTS "integrator_asaas_accounts_gestor_portfolio" ON "integrator_asaas_accounts";

DROP POLICY IF EXISTS "integrator_asaas_accounts_gestor_portfolio_select" ON "integrator_asaas_accounts";
CREATE POLICY "integrator_asaas_accounts_gestor_portfolio_select" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR SELECT
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "integrator_asaas_accounts_gestor_portfolio_insert" ON "integrator_asaas_accounts";
CREATE POLICY "integrator_asaas_accounts_gestor_portfolio_insert" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

DROP POLICY IF EXISTS "integrator_asaas_accounts_gestor_portfolio_update" ON "integrator_asaas_accounts";
CREATE POLICY "integrator_asaas_accounts_gestor_portfolio_update" ON "integrator_asaas_accounts"
  AS PERMISSIVE FOR UPDATE
  USING (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_scope', true) = 'GESTOR'
    AND public.current_actor_is_org_admin(
      NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "integrator_asaas_accounts"."organization_id"
        AND o."manager_id" = NULLIF(pg_catalog.current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- 6d. contract_items: trigger de coluna para UPDATE do GESTOR (somente devolução)
CREATE OR REPLACE FUNCTION public.guard_contract_items_gestor_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF pg_catalog.current_setting('app.current_scope', true) = 'GESTOR' THEN
    IF NEW."status"::text <> 'DESLIGADO'
       OR NEW."activation_status"::text <> 'DESATIVADO'
       OR (NEW."serial_number" IS NOT NULL AND NEW."serial_number" IS DISTINCT FROM OLD."serial_number") THEN
      RAISE EXCEPTION 'Gestor só pode desligar item de contrato na devolução (status=DESLIGADO, activation_status=DESATIVADO, serial_number NULL ou inalterado).';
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
       OR NEW."payment_confirmed_at" IS DISTINCT FROM OLD."payment_confirmed_at"
       OR NEW."confirmed_by" IS DISTINCT FROM OLD."confirmed_by"
       OR NEW."confirmation_reason" IS DISTINCT FROM OLD."confirmation_reason"
       OR NEW."disabled_reason" IS DISTINCT FROM OLD."disabled_reason"
       OR NEW."enabled_at" IS DISTINCT FROM OLD."enabled_at"
       OR NEW."latitude" IS DISTINCT FROM OLD."latitude"
       OR NEW."longitude" IS DISTINCT FROM OLD."longitude"
       OR NEW."accuracy_meters" IS DISTINCT FROM OLD."accuracy_meters"
       OR NEW."installed_at" IS DISTINCT FROM OLD."installed_at"
       OR NEW."installed_by" IS DISTINCT FROM OLD."installed_by"
       OR NEW."address_snapshot" IS DISTINCT FROM OLD."address_snapshot"
       OR NEW."installation_point_id" IS DISTINCT FROM OLD."installation_point_id"
       OR NEW."last_location_validated_at" IS DISTINCT FROM OLD."last_location_validated_at"
       OR NEW."last_location_validated_by" IS DISTINCT FROM OLD."last_location_validated_by"
       OR NEW."location_proof_method" IS DISTINCT FROM OLD."location_proof_method"
       OR NEW."location_bypass_reason" IS DISTINCT FROM OLD."location_bypass_reason"
       OR NEW."require_strong_proof" IS DISTINCT FROM OLD."require_strong_proof"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."deleted_at" IS DISTINCT FROM OLD."deleted_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by" THEN
      RAISE EXCEPTION 'Gestor não pode alterar campos protegidos do item de contrato.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "trg_guard_contract_items_gestor_update" ON "contract_items";
CREATE TRIGGER "trg_guard_contract_items_gestor_update"
  BEFORE UPDATE ON "contract_items"
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_contract_items_gestor_update();

-- Wave 2 (EGM): Integridade Financeira & RLS.
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- ---------------------------------------------------------------------------
-- 1. Atualizar trigger de closing_reports para permitir saída controlada de
--    AGUARDANDO_RESOLUCAO -> QUITADO pelo GESTOR (held_amount = 0, paid_at NOT NULL)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION guard_closing_report_gestor_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_settling_resolved boolean := (
    OLD."status"::text = 'AGUARDANDO_RESOLUCAO'
    AND NEW."status"::text = 'QUITADO'
    AND NEW."held_amount" = 0
    AND NEW."paid_at" IS NOT NULL
  );
BEGIN
  IF current_setting('app.current_scope', true) = 'GESTOR' THEN
    IF NEW."id" IS DISTINCT FROM OLD."id"
       OR NEW."organization_id" IS DISTINCT FROM OLD."organization_id"
       OR NEW."manager_id" IS DISTINCT FROM OLD."manager_id"
       OR NEW."period" IS DISTINCT FROM OLD."period"
       OR NEW."due_date" IS DISTINCT FROM OLD."due_date"
       OR NEW."total_amount" IS DISTINCT FROM OLD."total_amount"
       OR NEW."interest_amount" IS DISTINCT FROM OLD."interest_amount"
       OR NEW."fine_amount" IS DISTINCT FROM OLD."fine_amount"
       OR NEW."asaas_charge_id" IS DISTINCT FROM OLD."asaas_charge_id"
       OR NEW."generated_at" IS DISTINCT FROM OLD."generated_at"
       OR NEW."created_at" IS DISTINCT FROM OLD."created_at"
       OR NEW."created_by" IS DISTINCT FROM OLD."created_by"
       OR NEW."updated_by" IS DISTINCT FROM OLD."updated_by"
       OR NEW."version" IS DISTINCT FROM OLD."version"
       OR NEW."cutoff_date" IS DISTINCT FROM OLD."cutoff_date"
       OR NEW."superseded_by_id" IS DISTINCT FROM OLD."superseded_by_id"
       OR NEW."accepted_at" IS DISTINCT FROM OLD."accepted_at"
       OR NEW."accepted_by" IS DISTINCT FROM OLD."accepted_by" THEN
      RAISE EXCEPTION 'Gestor não pode alterar campos protegidos do fechamento.';
    END IF;
    IF NOT v_settling_resolved THEN
      IF NEW."status" IS DISTINCT FROM OLD."status"
         OR NEW."paid_at" IS DISTINCT FROM OLD."paid_at" THEN
        RAISE EXCEPTION 'Gestor só pode atualizar held_amount ou quitar fechamento AGUARDANDO_RESOLUCAO zerado.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. RLS UPDATE em access_blocks para GESTOR liberar bloqueio INTEGRADOR
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "access_blocks_gestor_portfolio_update" ON "access_blocks";
CREATE POLICY "access_blocks_gestor_portfolio_update" ON "access_blocks"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "scope"::text = 'INTEGRADOR'
    AND "ended_at" IS NULL
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "access_blocks"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "scope"::text = 'INTEGRADOR'
    AND "ended_at" IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "access_blocks"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

-- ---------------------------------------------------------------------------
-- 3. RLS UPDATE em comodato_withdrawals para GESTOR encerrar retirada na devolução
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "comodato_withdrawals_gestor_update" ON "comodato_withdrawals";
CREATE POLICY "comodato_withdrawals_gestor_update" ON "comodato_withdrawals"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

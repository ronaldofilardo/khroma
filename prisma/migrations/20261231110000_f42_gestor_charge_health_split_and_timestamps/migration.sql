-- Fatia 2 (F42 — EGM P0): Privacidade Financeira & Saúde Real.
--   1. S2.2: recria public.list_gestor_charge_health(UUID[]) removendo o filtro
--      `split = 'UNICO'` (expõe parcelas split EQUIPAMENTO/SERVICO da 1ª licença)
--      e adicionando 3 colunas não monetárias: split, boleto_sent_at e
--      integrator_reported_paid_at. Continua omitindo fisicamente total_amount,
--      interest_amount, fine_amount, asaas_invoice_url, asaas_charge_id,
--      manual_payment_method e confirmed_by.
--   2. Índice único parcial em distribution_invoices para evitar NF duplicada
--      por gestor (actor_company_id NULL não aciona UNIQUE padrão no PostgreSQL).

DROP FUNCTION IF EXISTS public.list_gestor_charge_health(UUID[]);

CREATE FUNCTION public.list_gestor_charge_health(
  p_organization_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  consumer_account_id UUID,
  channel charge_channel,
  status charge_status,
  split charge_split,
  period CHAR(7),
  due_date TIMESTAMPTZ(3),
  paid_at TIMESTAMPTZ(3),
  boleto_sent_at TIMESTAMPTZ(3),
  integrator_reported_paid_at TIMESTAMPTZ(3),
  installment_number INTEGER,
  total_installments INTEGER,
  installment_label VARCHAR(200),
  settlement_source charge_settlement_source,
  last_synced_at TIMESTAMPTZ(3),
  created_at TIMESTAMPTZ(3)
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_scope TEXT := COALESCE(current_setting('app.current_scope', true), '');
  v_org_id UUID := NULLIF(current_setting('app.current_organization_id', true), '')::uuid;
  v_actor_id UUID := NULLIF(current_setting('app.current_actor_id', true), '')::uuid;
  v_allowed_org_ids UUID[];
BEGIN
  IF v_prev_scope NOT IN ('GESTOR', 'SUPORTE')
     OR v_actor_id IS NULL
     OR (v_prev_scope = 'GESTOR' AND v_org_id IS NULL) THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE u."id" = v_actor_id
      AND u."deleted_at" IS NULL
      AND u."status" = 'ACTIVE'
      AND u."role"::text = v_prev_scope
      AND (v_prev_scope = 'SUPORTE' OR u."organization_id" = v_org_id)
  ) THEN
    RETURN;
  END IF;

  SELECT ARRAY_AGG(o."id")
  INTO v_allowed_org_ids
  FROM "organizations" o
  WHERE o."deleted_at" IS NULL
    AND (p_organization_ids IS NULL OR o."id" = ANY(p_organization_ids))
    AND (v_prev_scope = 'SUPORTE' OR o."manager_id" = v_org_id);

  IF v_allowed_org_ids IS NULL OR array_length(v_allowed_org_ids, 1) IS NULL THEN
    RETURN;
  END IF;

  PERFORM set_config('app.current_scope', 'SYSTEM', true);
  BEGIN
    RETURN QUERY
    SELECT
      c."id",
      c."organization_id",
      c."consumer_account_id",
      c."channel",
      c."status",
      c."split",
      c."period",
      c."due_date",
      c."paid_at",
      c."boleto_sent_at",
      c."integrator_reported_paid_at",
      c."installment_number",
      c."total_installments",
      c."installment_label",
      c."settlement_source",
      c."last_synced_at",
      c."created_at"
    FROM "charges" c
    WHERE c."deleted_at" IS NULL
      AND c."is_sandbox" = false
      AND c."organization_id" = ANY(v_allowed_org_ids);
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.current_scope', v_prev_scope, true);
    RAISE;
  END;

  PERFORM set_config('app.current_scope', v_prev_scope, true);
END;
$$;

-- Revogação defensiva caso o ambiente use roles PostgREST (Supabase).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_gestor_charge_health(UUID[]) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.list_gestor_charge_health(UUID[]) FROM authenticated';
  END IF;
END;
$$;

-- Índice único parcial para impedir NF duplicada por gestor no mesmo período.
CREATE UNIQUE INDEX IF NOT EXISTS "distribution_invoices_period_actor_org_id_invoice_number_uidx"
  ON "distribution_invoices"("period", "actor_org_id", "invoice_number")
  WHERE "actor_org_id" IS NOT NULL;

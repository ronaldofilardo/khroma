-- F36.2: Travamento de dueDay e termos de margem na 1ª inserção de ativos
-- Sigilo estrito: due_day_locked_at fica em consumer_accounts; margem fica em tabela dedicada com RLS exclusivo INTEGRADOR.

ALTER TABLE "consumer_accounts" ADD COLUMN "due_day_locked_at" TIMESTAMPTZ(3);

CREATE TABLE "integrator_account_margin_defaults" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "consumer_account_id" UUID NOT NULL,
  "margin_percent" DECIMAL(5,2) NOT NULL,
  "include_products_in_margin" BOOLEAN NOT NULL DEFAULT false,
  "locked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,

  CONSTRAINT "integrator_account_margin_defaults_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "integrator_account_margin_defaults_consumer_account_id_key"
  ON "integrator_account_margin_defaults"("consumer_account_id");

CREATE INDEX "integrator_account_margin_defaults_organization_id_idx"
  ON "integrator_account_margin_defaults"("organization_id");

ALTER TABLE "integrator_account_margin_defaults"
  ADD CONSTRAINT "integrator_account_margin_defaults_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "integrator_account_margin_defaults"
  ADD CONSTRAINT "integrator_account_margin_defaults_consumer_account_id_fkey"
  FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "integrator_account_margin_defaults" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrator_account_margin_defaults" FORCE ROW LEVEL SECURITY;

CREATE POLICY "integrator_account_margin_defaults_integrator_select" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

CREATE POLICY "integrator_account_margin_defaults_integrator_insert" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

CREATE POLICY "integrator_account_margin_defaults_integrator_update" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR UPDATE
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  )
  WITH CHECK (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

CREATE POLICY "integrator_account_margin_defaults_integrator_delete" ON "integrator_account_margin_defaults"
  AS PERMISSIVE FOR DELETE
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

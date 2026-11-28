-- CreateEnum
CREATE TYPE "consumer_account_kind" AS ENUM ('CONDOMINIO', 'EMPRESA', 'INDUSTRIA', 'RESIDENCIA');

-- CreateEnum
CREATE TYPE "asset_license_status" AS ENUM ('LIGADO', 'DESLIGADO');

-- CreateTable
CREATE TABLE "consumer_accounts" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "kind" "consumer_account_kind" NOT NULL,
    "due_day" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "consumer_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_items" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "consumer_account_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "status" "asset_license_status" NOT NULL DEFAULT 'DESLIGADO',
    "enabled_at" TIMESTAMPTZ(3),
    "disabled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "contract_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "consumer_accounts_organization_id_deleted_at_idx" ON "consumer_accounts"("organization_id", "deleted_at");

-- CreateIndex
CREATE INDEX "contract_items_consumer_account_id_idx" ON "contract_items"("consumer_account_id");

-- CreateIndex
CREATE INDEX "contract_items_organization_id_idx" ON "contract_items"("organization_id");

-- AddForeignKey
ALTER TABLE "contract_items" ADD CONSTRAINT "contract_items_consumer_account_id_fkey" FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_items" ADD CONSTRAINT "contract_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Vencimento: dia do mês de livre escolha do integrador (D-25), 1..31.
ALTER TABLE "consumer_accounts" ADD CONSTRAINT "consumer_accounts_due_day_check"
  CHECK ("due_day" >= 1 AND "due_day" <= 31);

-- ---------------------------------------------------------------------------
-- F3 RLS (R-24): painel do Integrador — cada integrador enxerga somente as
-- suas contas e ativos (caminho tenant, organization_id do dono). O SUPORTE
-- tem leitura global de oversight (caminho global SUPORTE).
-- ---------------------------------------------------------------------------
ALTER TABLE "consumer_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consumer_accounts" FORCE ROW LEVEL SECURITY;
ALTER TABLE "contract_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contract_items" FORCE ROW LEVEL SECURITY;

CREATE POLICY "consumer_accounts_tenant_isolation" ON "consumer_accounts"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "consumer_accounts_support_global" ON "consumer_accounts"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "contract_items_tenant_isolation" ON "contract_items"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "contract_items_support_global" ON "contract_items"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- license_prices: o Integrador lê a tabela oficial de preços porque é ele quem
-- paga o valor da licença ao SUPORTE (faturamento do painel). Escrita continua
-- exclusiva do SUPORTE (política license_prices_support existente).
CREATE POLICY "license_prices_integrator_read" ON "license_prices"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'INTEGRADOR');

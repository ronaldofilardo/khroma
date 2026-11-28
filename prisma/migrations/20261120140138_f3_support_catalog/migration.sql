-- CreateEnum
CREATE TYPE "participation_actor" AS ENUM ('SUPORTE', 'SPE', 'GESTOR');

-- CreateEnum
CREATE TYPE "participation_status" AS ENUM ('RASCUNHO', 'APROVADA');

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" VARCHAR(500),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "responsible_companies" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "document_encrypted" TEXT,
    "document_hash" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "responsible_companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_company_links" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_company_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license_prices" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "license_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_participations" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "actor" "participation_actor" NOT NULL,
    "role" VARCHAR(80) NOT NULL,
    "share_percent" DECIMAL(5,2) NOT NULL,
    "status" "participation_status" NOT NULL DEFAULT 'RASCUNHO',
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_participations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delinquency_policies" (
    "id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "block_after_days" INTEGER NOT NULL DEFAULT 5,
    "tolerance_days" INTEGER NOT NULL DEFAULT 0,
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "delinquency_policies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_code_key" ON "products"("code");

-- CreateIndex
CREATE INDEX "products_deleted_at_idx" ON "products"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "responsible_companies_document_hash_key" ON "responsible_companies"("document_hash");

-- CreateIndex
CREATE INDEX "responsible_companies_deleted_at_idx" ON "responsible_companies"("deleted_at");

-- CreateIndex
CREATE INDEX "product_company_links_product_id_valid_from_idx" ON "product_company_links"("product_id", "valid_from");

-- CreateIndex
CREATE INDEX "product_company_links_company_id_idx" ON "product_company_links"("company_id");

-- CreateIndex
CREATE INDEX "license_prices_product_id_valid_from_idx" ON "license_prices"("product_id", "valid_from");

-- CreateIndex
CREATE INDEX "product_participations_product_id_status_idx" ON "product_participations"("product_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "delinquency_policies_version_key" ON "delinquency_policies"("version");

-- CreateIndex
CREATE INDEX "delinquency_policies_valid_from_idx" ON "delinquency_policies"("valid_from");

-- AddForeignKey
ALTER TABLE "product_company_links" ADD CONSTRAINT "product_company_links_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_company_links" ADD CONSTRAINT "product_company_links_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "responsible_companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license_prices" ADD CONSTRAINT "license_prices_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_participations" ADD CONSTRAINT "product_participations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- F3 RLS (R-24): catálogo do SUPORTE é escrita exclusiva do escopo SUPORTE.
-- products tem leitura liberada aos parceiros autenticados (config:read).
-- Demais tabelas de configuração (SPE, vínculos, preços, participações e
-- política de inadimplência) não são lidas por parceiros: só SUPORTE.
-- ---------------------------------------------------------------------------
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" FORCE ROW LEVEL SECURITY;
ALTER TABLE "responsible_companies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "responsible_companies" FORCE ROW LEVEL SECURITY;
ALTER TABLE "product_company_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_company_links" FORCE ROW LEVEL SECURITY;
ALTER TABLE "license_prices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "license_prices" FORCE ROW LEVEL SECURITY;
ALTER TABLE "product_participations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_participations" FORCE ROW LEVEL SECURITY;
ALTER TABLE "delinquency_policies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "delinquency_policies" FORCE ROW LEVEL SECURITY;

-- products: escrita só SUPORTE; leitura para qualquer escopo autenticado.
CREATE POLICY "products_support_write" ON "products"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "products_partner_read" ON "products"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) IN ('GESTOR', 'INTEGRADOR', 'CONSUMIDOR'));

-- Demais tabelas de configuração: somente o escopo SUPORTE.
CREATE POLICY "responsible_companies_support" ON "responsible_companies"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "product_company_links_support" ON "product_company_links"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "license_prices_support" ON "license_prices"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "product_participations_support" ON "product_participations"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "delinquency_policies_support" ON "delinquency_policies"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

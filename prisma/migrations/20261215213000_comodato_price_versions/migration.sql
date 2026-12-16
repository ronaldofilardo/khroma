-- Tabela versionada global de valores de comodato (24, 36 e 48 meses).
-- Backfill inicial (v1) a partir dos preços vigentes em license_prices.

CREATE TABLE "comodato_price_versions" (
    "id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "effective_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "comodato_price_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "comodato_price_entries" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "price_24" DECIMAL(12,2),
    "price_36" DECIMAL(12,2),
    "price_48" DECIMAL(12,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comodato_price_entries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "comodato_price_versions_version_key" ON "comodato_price_versions"("version");
CREATE INDEX "comodato_price_versions_effective_from_idx" ON "comodato_price_versions"("effective_from");

CREATE UNIQUE INDEX "comodato_price_entries_version_id_product_id_key" ON "comodato_price_entries"("version_id", "product_id");
CREATE INDEX "comodato_price_entries_product_id_idx" ON "comodato_price_entries"("product_id");

ALTER TABLE "comodato_price_entries"
    ADD CONSTRAINT "comodato_price_entries_version_id_fkey"
    FOREIGN KEY ("version_id") REFERENCES "comodato_price_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "comodato_price_entries"
    ADD CONSTRAINT "comodato_price_entries_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS (R-24): escrita exclusiva SUPORTE/SYSTEM; leitura também para GESTOR/INTEGRADOR.
ALTER TABLE "comodato_price_versions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_price_versions" FORCE ROW LEVEL SECURITY;
ALTER TABLE "comodato_price_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_price_entries" FORCE ROW LEVEL SECURITY;

CREATE POLICY "comodato_price_versions_support_all" ON "comodato_price_versions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_price_versions_system_all" ON "comodato_price_versions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_price_versions_partners_read" ON "comodato_price_versions"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) IN ('GESTOR', 'INTEGRADOR'));

CREATE POLICY "comodato_price_entries_support_all" ON "comodato_price_entries"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_price_entries_system_all" ON "comodato_price_entries"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_price_entries_partners_read" ON "comodato_price_entries"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) IN ('GESTOR', 'INTEGRADOR'));

-- Backfill idempotente da versão inicial (v1) a partir de license_prices vigentes.
WITH seed_version AS (
  INSERT INTO "comodato_price_versions" ("id", "version", "effective_from", "notes", "created_at", "updated_at")
  SELECT
    gen_random_uuid(),
    1,
    COALESCE((SELECT MIN("valid_from") FROM "license_prices" WHERE "valid_to" IS NULL), NOW()),
    'Versão inicial migrada do catálogo vigente',
    NOW(),
    NOW()
  WHERE EXISTS (SELECT 1 FROM "license_prices" WHERE "valid_to" IS NULL)
    AND NOT EXISTS (SELECT 1 FROM "comodato_price_versions")
  RETURNING "id"
)
INSERT INTO "comodato_price_entries" ("id", "version_id", "product_id", "price_24", "price_36", "price_48", "created_at")
SELECT
  gen_random_uuid(),
  sv."id",
  lp."product_id",
  MAX(CASE WHEN lp."term_months" = 24 THEN lp."amount" END),
  MAX(CASE WHEN lp."term_months" = 36 THEN lp."amount" END),
  MAX(CASE WHEN lp."term_months" = 48 THEN lp."amount" END),
  NOW()
FROM seed_version sv
JOIN "license_prices" lp ON lp."valid_to" IS NULL
JOIN "products" p ON p."id" = lp."product_id" AND p."deleted_at" IS NULL
GROUP BY sv."id", lp."product_id";

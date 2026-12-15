-- Adiciona prazo de contrato (24/36/48 meses) em LicensePrice e ConsumerAccount,
-- garante o produto KME-0201 (Painel Led mt²) e sincroniza os preços de 24/36/48 meses
-- para todos os 22 produtos/serviços do catálogo.

ALTER TABLE "license_prices"
  ADD COLUMN IF NOT EXISTS "term_months" INTEGER NOT NULL DEFAULT 24;

CREATE INDEX IF NOT EXISTS "license_prices_product_id_term_months_valid_from_idx"
  ON "license_prices"("product_id", "term_months", "valid_from");

ALTER TABLE "consumer_accounts"
  ADD COLUMN IF NOT EXISTS "contract_term_months" INTEGER NOT NULL DEFAULT 24;

-- Garante o produto KME-0201 (Painel Led mt², hardware com comodato, sem serviços).
INSERT INTO "products" (
  "id", "code", "name", "active", "is_hardware", "has_comodato", "comodato_months", "created_at", "updated_at"
)
VALUES (
  gen_random_uuid(), 'KME-0201', 'Painel Led mt²', true, true, true, 24, NOW(), NOW()
)
ON CONFLICT ("code") DO NOTHING;

-- Vincula KME-0201 à SPE SIERRA caso ainda não possua vínculo vigente.
INSERT INTO "product_company_links" (
  "id", "product_id", "company_id", "valid_from", "repass_amount", "created_at", "updated_at"
)
SELECT
  gen_random_uuid(), p."id", c."id", NOW(), 0, NOW(), NOW()
FROM "products" p
JOIN "responsible_companies" c ON UPPER(c."name") = 'SIERRA' AND c."deleted_at" IS NULL
WHERE p."code" = 'KME-0201'
  AND NOT EXISTS (
    SELECT 1 FROM "product_company_links" pcl
    WHERE pcl."product_id" = p."id" AND pcl."valid_to" IS NULL
  );

-- Sincroniza os preços vigentes de 24, 36 e 48 meses para os 22 códigos oficiais.
WITH desired_prices("code", "term_months", "amount") AS (
  VALUES
    ('KMS-0101', 24, 39.00::numeric), ('KMS-0101', 36, 35.62::numeric), ('KMS-0101', 48, 32.53::numeric),
    ('KMS-0102', 24, 239.00::numeric), ('KMS-0102', 36, 218.26::numeric), ('KMS-0102', 48, 199.33::numeric),
    ('KMC-0101', 24, 29.00::numeric), ('KMC-0101', 36, 26.48::numeric), ('KMC-0101', 48, 24.19::numeric),
    ('KMS-0104', 24, 39.00::numeric), ('KMS-0104', 36, 35.62::numeric), ('KMS-0104', 48, 32.53::numeric),
    ('KMS-0105', 24, 8.90::numeric),  ('KMS-0105', 36, 8.13::numeric),  ('KMS-0105', 48, 7.42::numeric),
    ('KMS-0106', 24, 159.00::numeric), ('KMS-0106', 36, 145.21::numeric), ('KMS-0106', 48, 132.61::numeric),
    ('KMS-0107', 24, 139.00::numeric), ('KMS-0107', 36, 126.94::numeric), ('KMS-0107', 48, 115.93::numeric),
    ('KMS-0108', 24, 269.00::numeric), ('KMS-0108', 36, 245.66::numeric), ('KMS-0108', 48, 224.35::numeric),
    ('KMS-0109', 24, 239.00::numeric), ('KMS-0109', 36, 218.26::numeric), ('KMS-0109', 48, 199.33::numeric),
    ('KMS-0110', 24, 31.90::numeric), ('KMS-0110', 36, 29.13::numeric), ('KMS-0110', 48, 26.60::numeric),
    ('KMS-0111', 24, 31.90::numeric), ('KMS-0111', 36, 29.13::numeric), ('KMS-0111', 48, 26.60::numeric),
    ('KMS-0112', 24, 31.90::numeric), ('KMS-0112', 36, 29.13::numeric), ('KMS-0112', 48, 26.60::numeric),
    ('KMS-0114', 24, 31.90::numeric), ('KMS-0114', 36, 29.13::numeric), ('KMS-0114', 48, 26.60::numeric),
    ('KMS-0115', 24, 31.90::numeric), ('KMS-0115', 36, 29.13::numeric), ('KMS-0115', 48, 26.60::numeric),
    ('KMS-0116', 24, 300.00::numeric), ('KMS-0116', 36, 273.97::numeric), ('KMS-0116', 48, 250.20::numeric),
    ('KME-0201', 24, 1600.00::numeric), ('KME-0201', 36, 1461.19::numeric), ('KME-0201', 48, 1334.42::numeric),
    ('KME-0202', 24, 75.00::numeric), ('KME-0202', 36, 68.49::numeric), ('KME-0202', 48, 62.55::numeric),
    ('KME-0203', 24, 43.00::numeric), ('KME-0203', 36, 39.27::numeric), ('KME-0203', 48, 35.86::numeric),
    ('KME-0204', 24, 850.00::numeric), ('KME-0204', 36, 776.26::numeric), ('KME-0204', 48, 708.91::numeric),
    ('KME-0205', 24, 27.00::numeric), ('KME-0205', 36, 24.66::numeric), ('KME-0205', 48, 22.52::numeric),
    ('KME-0206', 24, 49.00::numeric), ('KME-0206', 36, 44.75::numeric), ('KME-0206', 48, 40.87::numeric),
    ('KME-0207', 24, 36.00::numeric), ('KME-0207', 36, 32.88::numeric), ('KME-0207', 48, 30.02::numeric)
),
closed_old AS (
  UPDATE "license_prices" lp
  SET "valid_to" = NOW(), "updated_at" = NOW()
  FROM "products" p, desired_prices dp
  WHERE lp."product_id" = p."id"
    AND p."code" = dp."code"
    AND lp."term_months" = dp."term_months"
    AND lp."valid_to" IS NULL
    AND lp."amount" <> dp."amount"
  RETURNING lp."id"
)
INSERT INTO "license_prices" (
  "id", "product_id", "term_months", "amount", "valid_from", "created_at", "updated_at"
)
SELECT
  gen_random_uuid(), p."id", dp."term_months", dp."amount", NOW(), NOW(), NOW()
FROM "products" p
JOIN desired_prices dp ON dp."code" = p."code"
WHERE NOT EXISTS (
  SELECT 1
  FROM "license_prices" lp
  WHERE lp."product_id" = p."id"
    AND lp."term_months" = dp."term_months"
    AND lp."valid_to" IS NULL
    AND lp."amount" = dp."amount"
);

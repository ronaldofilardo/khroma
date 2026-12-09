-- Fatia 31: Equipamentos Não Khroma armazenados diretamente em contract_items (fora de products).

ALTER TABLE "contract_items" ALTER COLUMN "product_id" DROP NOT NULL;

ALTER TABLE "contract_items"
  ADD COLUMN "is_third_party_hardware" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "third_party_name" VARCHAR(160),
  ADD COLUMN "third_party_manufacturer" VARCHAR(100);

-- Backfill de contract_items legados apontando para produtos criados pelo fluxo Não Khroma.
WITH legacy_third_party_products AS (
  SELECT
    p."id",
    p."name",
    COALESCE(
      NULLIF(BTRIM(substring(p."description" FROM '^Equipamento próprio do cliente \(([^)]+)\)')), ''),
      'Terceiro'
    ) AS manufacturer
  FROM "products" p
  WHERE p."is_hardware" = true
    AND p."has_comodato" = false
    AND p."description" LIKE 'Equipamento próprio do cliente (%'
)
UPDATE "contract_items" ci
SET
  "is_third_party_hardware" = true,
  "third_party_manufacturer" = LEFT(ltp.manufacturer, 100),
  "third_party_name" = LEFT(
    COALESCE(
      NULLIF(BTRIM(regexp_replace(ltp."name", '\s*\([^)]+\)\s*$', '')), ''),
      ltp."name"
    ),
    160
  ),
  "product_id" = NULL
FROM legacy_third_party_products ltp
WHERE ci."product_id" = ltp."id";

-- Soft-delete dos produtos legados Não Khroma sem outros vínculos no catálogo/estoque/pedidos.
UPDATE "products" p
SET
  "active" = false,
  "deleted_at" = COALESCE(p."deleted_at", NOW())
WHERE p."is_hardware" = true
  AND p."has_comodato" = false
  AND p."description" LIKE 'Equipamento próprio do cliente (%'
  AND p."deleted_at" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "contract_items" ci WHERE ci."product_id" = p."id")
  AND NOT EXISTS (SELECT 1 FROM "license_prices" lp WHERE lp."product_id" = p."id")
  AND NOT EXISTS (SELECT 1 FROM "equipment_inventories" ei WHERE ei."product_id" = p."id")
  AND NOT EXISTS (SELECT 1 FROM "equipment_batches" eb WHERE eb."product_id" = p."id")
  AND NOT EXISTS (
    SELECT 1 FROM "equipment_requests" er
    WHERE er."product_id" = p."id" OR er."combo_camera_product_id" = p."id"
  )
  AND NOT EXISTS (SELECT 1 FROM "product_company_links" pcl WHERE pcl."product_id" = p."id")
  AND NOT EXISTS (SELECT 1 FROM "product_participations" pp WHERE pp."product_id" = p."id");

ALTER TABLE "contract_items"
  ADD CONSTRAINT "contract_items_third_party_consistency_check"
  CHECK (
    ("is_third_party_hardware" = false AND "product_id" IS NOT NULL)
    OR (
      "is_third_party_hardware" = true
      AND "product_id" IS NULL
      AND "third_party_name" IS NOT NULL
      AND "third_party_manufacturer" IS NOT NULL
    )
  );

-- F41: Hardware category on products/third-party contract items and camera-only service links.

CREATE TYPE "hardware_category" AS ENUM ('CAMERA', 'CONECTIVIDADE', 'TOTEM', 'PAINEL', 'OUTRO');

ALTER TABLE "products"
  ADD COLUMN "hardware_category" "hardware_category";

ALTER TABLE "contract_items"
  ADD COLUMN "third_party_category" "hardware_category";

UPDATE "products"
SET "hardware_category" = CASE
  WHEN "code" = 'KME-0205' THEN 'CAMERA'::"hardware_category"
  WHEN "code" IN ('KME-0206', 'KME-0207') THEN 'CONECTIVIDADE'::"hardware_category"
  WHEN "code" IN ('KME-0202', 'KME-0203', 'KME-0204', 'KMS-0116') THEN 'TOTEM'::"hardware_category"
  WHEN "code" = 'KME-0201' THEN 'PAINEL'::"hardware_category"
  ELSE 'OUTRO'::"hardware_category"
END
WHERE "is_hardware" = true;

UPDATE "contract_items" AS target
SET "third_party_category" = CASE
  WHEN EXISTS (
    SELECT 1
    FROM "contract_items" AS child
    WHERE child."parent_item_id" = target."id"
      AND child."deleted_at" IS NULL
  ) OR (
    target."equipment_combo_id" IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM "contract_items" AS shared
      INNER JOIN "products" AS srv ON srv."id" = shared."product_id"
      WHERE shared."equipment_combo_id" = target."equipment_combo_id"
        AND shared."parent_item_id" IS NULL
        AND shared."deleted_at" IS NULL
        AND srv."is_hardware" = false
    )
  ) THEN 'CAMERA'::"hardware_category"
  ELSE 'OUTRO'::"hardware_category"
END
WHERE target."is_third_party_hardware" = true;

-- Idempotent cleanup: only CAMERA hardware may keep service links, and KMS-0101 is account-level.
DELETE FROM "product_service_links" AS link
USING "products" AS hw, "products" AS srv
WHERE link."hardware_id" = hw."id"
  AND link."service_id" = srv."id"
  AND (
    hw."hardware_category" IS DISTINCT FROM 'CAMERA'::"hardware_category"
    OR srv."code" = 'KMS-0101'
  );

-- Remove vínculos de serviço de hardwares que não são câmeras (Totens, Roteador 4G e Chip 4G).
-- Serviços adicionais passam a ser exclusivos de câmeras (ex.: KME-0205) e equipamentos de terceiros.
DELETE FROM "product_service_links"
WHERE "hardware_id" IN (
  SELECT "id"
  FROM "products"
  WHERE "code" IN ('KME-0202', 'KME-0203', 'KME-0204', 'KME-0206', 'KME-0207', 'KMS-0116')
);

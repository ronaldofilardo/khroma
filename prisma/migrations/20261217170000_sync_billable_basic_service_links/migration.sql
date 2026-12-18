-- Sync mandatory (OBRIGATORIO) billable basic service links for homologated hardware.
-- Idempotent: safe to re-run and no-op if products are not yet seeded.
WITH required_links (hardware_code, service_code) AS (
  VALUES
    ('KME-0202', 'KMS-0104'),
    ('KME-0203', 'KMS-0104'),
    ('KME-0204', 'KMS-0104'),
    ('KME-0205', 'KMS-0102'),
    ('KME-0205', 'KMS-0104'),
    ('KME-0206', 'KMS-0101'),
    ('KME-0206', 'KMS-0102'),
    ('KME-0207', 'KMS-0101'),
    ('KME-0207', 'KMS-0102')
)
INSERT INTO product_service_links (id, hardware_id, service_id, kind, created_at)
SELECT
  gen_random_uuid(),
  hw.id,
  srv.id,
  'OBRIGATORIO'::"service_link_kind",
  NOW()
FROM required_links rl
JOIN products hw
  ON hw.code = rl.hardware_code
 AND hw.is_hardware = true
 AND hw.deleted_at IS NULL
JOIN products srv
  ON srv.code = rl.service_code
 AND srv.is_hardware = false
 AND srv.deleted_at IS NULL
ON CONFLICT (hardware_id, service_id)
DO UPDATE SET kind = 'OBRIGATORIO'::"service_link_kind";

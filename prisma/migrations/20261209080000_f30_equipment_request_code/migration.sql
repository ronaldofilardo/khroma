-- Fatia 1: Código legível único (PED-YYYY-NNNNN) em equipment_requests com backfill determinístico.

CREATE SEQUENCE IF NOT EXISTS "equipment_request_code_seq" START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION next_equipment_request_code()
RETURNS VARCHAR(24)
LANGUAGE SQL
AS $$
  SELECT 'PED-' || to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(nextval('equipment_request_code_seq')::text, 5, '0');
$$;

ALTER TABLE "equipment_requests" ADD COLUMN "request_code" VARCHAR(24);

WITH ordered AS (
  SELECT
    id,
    'PED-' || to_char(created_at AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(row_number() OVER (ORDER BY created_at ASC, id ASC)::text, 5, '0') AS code
  FROM "equipment_requests"
)
UPDATE "equipment_requests" er
SET "request_code" = ordered.code
FROM ordered
WHERE er.id = ordered.id;

SELECT setval(
  'equipment_request_code_seq',
  GREATEST(COALESCE((SELECT count(*) FROM "equipment_requests"), 0), 1),
  (SELECT count(*) > 0 FROM "equipment_requests")
);

ALTER TABLE "equipment_requests" ALTER COLUMN "request_code" SET DEFAULT next_equipment_request_code();
ALTER TABLE "equipment_requests" ALTER COLUMN "request_code" SET NOT NULL;

CREATE UNIQUE INDEX "equipment_requests_request_code_key" ON "equipment_requests"("request_code");

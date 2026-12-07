ALTER TYPE "equipment_request_status" ADD VALUE IF NOT EXISTS 'ENCAMINHADO_SUPORTE';

ALTER TABLE "equipment_requests"
  ADD COLUMN IF NOT EXISTS "origin_request_id" UUID;

ALTER TABLE "equipment_requests"
  ADD CONSTRAINT "equipment_requests_origin_request_id_fkey"
    FOREIGN KEY ("origin_request_id") REFERENCES "equipment_requests"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "equipment_requests_origin_request_id_idx"
  ON "equipment_requests"("origin_request_id");

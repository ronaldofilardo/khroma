-- F33: Cabeçalho de documento fiscal de transporte/remessa (EquipmentDispatchDocument) com RLS

CREATE TYPE "equipment_dispatch_type" AS ENUM ('COM_PEDIDO', 'AVULSO');

CREATE TABLE "equipment_dispatch_documents" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "document_number" VARCHAR(100) NOT NULL,
  "issuer_org_id" UUID NOT NULL,
  "recipient_org_id" UUID NOT NULL,
  "dispatch_type" "equipment_dispatch_type" NOT NULL,
  "issued_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_by" UUID,
  "updated_by" UUID,

  CONSTRAINT "equipment_dispatch_documents_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "equipment_dispatch_documents_document_number_idx"
  ON "equipment_dispatch_documents"("document_number");

CREATE INDEX "equipment_dispatch_documents_issuer_org_id_idx"
  ON "equipment_dispatch_documents"("issuer_org_id");

CREATE INDEX "equipment_dispatch_documents_recipient_org_id_idx"
  ON "equipment_dispatch_documents"("recipient_org_id");

ALTER TABLE "equipment_movements"
  ADD COLUMN "dispatch_document_id" UUID;

CREATE INDEX "equipment_movements_dispatch_document_id_idx"
  ON "equipment_movements"("dispatch_document_id");

ALTER TABLE "equipment_movements"
  ADD CONSTRAINT "equipment_movements_dispatch_document_id_fkey"
  FOREIGN KEY ("dispatch_document_id") REFERENCES "equipment_dispatch_documents"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS (R-24) replicando equipment_movements
ALTER TABLE "equipment_dispatch_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_dispatch_documents" FORCE ROW LEVEL SECURITY;

CREATE POLICY "equipment_dispatch_documents_support_all"
  ON "equipment_dispatch_documents"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "equipment_dispatch_documents_system_all"
  ON "equipment_dispatch_documents"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "equipment_dispatch_documents_tenant_select"
  ON "equipment_dispatch_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    issuer_org_id::text = current_setting('app.current_organization_id', true)
    OR recipient_org_id::text = current_setting('app.current_organization_id', true)
  );

CREATE POLICY "equipment_dispatch_documents_tenant_insert"
  ON "equipment_dispatch_documents"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    issuer_org_id::text = current_setting('app.current_organization_id', true)
  );

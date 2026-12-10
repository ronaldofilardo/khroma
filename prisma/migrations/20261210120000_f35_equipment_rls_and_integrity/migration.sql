-- F35: Integridade referencial em pedidos/movimentos, unicidade de NF por emissor,
-- soft delete (R-33) e RLS para visibilidade de pedido escalonado e estorno de fulfillment.

-- 1. B7: Soft delete em equipment_requests e ON DELETE RESTRICT em FKs de histórico
ALTER TABLE "equipment_requests"
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMPTZ(3);

ALTER TABLE "equipment_requests"
  DROP CONSTRAINT IF EXISTS "equipment_requests_requester_org_id_fkey";

ALTER TABLE "equipment_requests"
  ADD CONSTRAINT "equipment_requests_requester_org_id_fkey"
  FOREIGN KEY ("requester_org_id") REFERENCES "organizations"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "equipment_movements"
  DROP CONSTRAINT IF EXISTS "equipment_movements_request_id_fkey";

ALTER TABLE "equipment_movements"
  ADD CONSTRAINT "equipment_movements_request_id_fkey"
  FOREIGN KEY ("request_id") REFERENCES "equipment_requests"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. B8: Unicidade determinística de NF de remessa por organização emissora
CREATE UNIQUE INDEX "equipment_dispatch_documents_issuer_org_id_document_number_key"
  ON "equipment_dispatch_documents"("issuer_org_id", "document_number");

-- 3. B2: RLS para Integrador visualizar o pedido filho escalonado ao Suporte
-- Usa função SECURITY DEFINER para evitar recursão infinita na própria tabela equipment_requests.
CREATE OR REPLACE FUNCTION public.is_origin_equipment_request_requester(p_origin_request_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "equipment_requests" parent
    WHERE parent.id = p_origin_request_id
      AND parent.requester_org_id::text = current_setting('app.current_organization_id', true)
  );
$$;

CREATE POLICY equipment_requests_origin_requester_select
  ON "equipment_requests"
  AS PERMISSIVE FOR SELECT
  USING (
    origin_request_id IS NOT NULL
    AND public.is_origin_equipment_request_requester(origin_request_id)
  );

-- 4. B4: RLS DELETE em equipment_request_fulfillments para o Gestor estornar vínculo na devolução
CREATE POLICY equipment_request_fulfillments_target_delete
  ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM "equipment_requests" r
      WHERE r.id = "equipment_request_fulfillments".request_id
        AND r.target_org_id::text = current_setting('app.current_organization_id', true)
    )
  );

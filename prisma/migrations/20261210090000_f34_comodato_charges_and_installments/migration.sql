-- F34: Preço de equipamento em Product + ComodatoCharge & ComodatoInstallment (B2B Asaas) com RLS e unique parcial

ALTER TABLE "products"
  ADD COLUMN "equipment_price" DECIMAL(12, 2);

CREATE TABLE "comodato_charges" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "manager_id" UUID,
  "equipment_request_id" UUID,
  "dispatch_document_id" UUID,
  "product_id" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "total_amount" DECIMAL(12, 2) NOT NULL,
  "installments_count" INTEGER NOT NULL,
  "channel" "charge_channel" NOT NULL DEFAULT 'ASAAS',
  "status" "charge_status" NOT NULL DEFAULT 'EMITIDA',
  "confirmed_by" "activation_confirmed_by",
  "confirmation_reason" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_by" UUID,
  "updated_by" UUID,
  "deleted_at" TIMESTAMPTZ(3),

  CONSTRAINT "comodato_charges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "comodato_charges_organization_id_status_idx"
  ON "comodato_charges"("organization_id", "status");

CREATE INDEX "comodato_charges_manager_id_idx"
  ON "comodato_charges"("manager_id");

CREATE INDEX "comodato_charges_dispatch_document_id_idx"
  ON "comodato_charges"("dispatch_document_id");

CREATE INDEX "comodato_charges_equipment_request_id_idx"
  ON "comodato_charges"("equipment_request_id");

-- Índice único parcial (R-47): impede emissão duplicada de comodato para o mesmo pedido ativo
CREATE UNIQUE INDEX "comodato_charges_active_request_uidx"
  ON "comodato_charges"("equipment_request_id")
  WHERE "equipment_request_id" IS NOT NULL AND "status" <> 'CANCELADA' AND "deleted_at" IS NULL;

ALTER TABLE "comodato_charges"
  ADD CONSTRAINT "comodato_charges_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "comodato_installments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "comodato_charge_id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "manager_id" UUID,
  "installment_number" INTEGER NOT NULL,
  "total_installments" INTEGER NOT NULL,
  "due_date" TIMESTAMPTZ(3) NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL,
  "status" "charge_status" NOT NULL DEFAULT 'EMITIDA',
  "asaas_charge_id" VARCHAR(80),
  "boleto_sent_at" TIMESTAMPTZ(3),
  "boleto_reference" VARCHAR(120),
  "integrator_reported_paid_at" TIMESTAMPTZ(3),
  "paid_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "comodato_installments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "comodato_installments_asaas_charge_id_key"
  ON "comodato_installments"("asaas_charge_id");

CREATE UNIQUE INDEX "comodato_installments_comodato_charge_id_installment_number_key"
  ON "comodato_installments"("comodato_charge_id", "installment_number");

CREATE INDEX "comodato_installments_organization_id_status_idx"
  ON "comodato_installments"("organization_id", "status");

ALTER TABLE "comodato_installments"
  ADD CONSTRAINT "comodato_installments_comodato_charge_id_fkey"
  FOREIGN KEY ("comodato_charge_id") REFERENCES "comodato_charges"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS (R-24) para comodato_charges
ALTER TABLE "comodato_charges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_charges" FORCE ROW LEVEL SECURITY;

CREATE POLICY "comodato_charges_support_all" ON "comodato_charges"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_charges_system_all" ON "comodato_charges"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_charges_tenant_select" ON "comodato_charges"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    OR (
      current_setting('app.current_scope', true) = 'GESTOR'
      AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "comodato_charges_tenant_update" ON "comodato_charges"
  AS PERMISSIVE FOR UPDATE
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "comodato_charges_gestor_insert" ON "comodato_charges"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- RLS (R-24) para comodato_installments
ALTER TABLE "comodato_installments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_installments" FORCE ROW LEVEL SECURITY;

CREATE POLICY "comodato_installments_support_all" ON "comodato_installments"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_installments_system_all" ON "comodato_installments"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_installments_tenant_select" ON "comodato_installments"
  AS PERMISSIVE FOR SELECT
  USING (
    "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    OR (
      current_setting('app.current_scope', true) = 'GESTOR'
      AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

CREATE POLICY "comodato_installments_tenant_update" ON "comodato_installments"
  AS PERMISSIVE FOR UPDATE
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "comodato_installments_gestor_insert" ON "comodato_installments"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

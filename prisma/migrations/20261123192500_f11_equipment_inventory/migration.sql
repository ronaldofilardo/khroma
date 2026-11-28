-- CreateEnum
CREATE TYPE "equipment_status" AS ENUM ('EM_ESTOQUE', 'EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR', 'EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR', 'INSTALADO', 'RMA_DEFEITO', 'BAIXADO');

-- CreateTable
CREATE TABLE "equipment_inventories" (
    "id" UUID NOT NULL,
    "serial_number" VARCHAR(100) NOT NULL,
    "product_id" UUID NOT NULL,
    "assigned_org_id" UUID NOT NULL,
    "distributor_org_id" UUID,
    "current_consumer_account_id" UUID,
    "status" "equipment_status" NOT NULL DEFAULT 'CONSIGNADO_INTEGRADOR',
    "comodato_months_total" INTEGER NOT NULL DEFAULT 24,
    "comodato_months_elapsed" INTEGER NOT NULL DEFAULT 0,
    "replaced_by_serial" VARCHAR(100),
    "replaces_serial" VARCHAR(100),
    "installed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "equipment_inventories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "equipment_inventories_serial_number_key" ON "equipment_inventories"("serial_number");

-- CreateIndex
CREATE INDEX "equipment_inventories_assigned_org_id_status_idx" ON "equipment_inventories"("assigned_org_id", "status");

-- CreateIndex
CREATE INDEX "equipment_inventories_distributor_org_id_status_idx" ON "equipment_inventories"("distributor_org_id", "status");

-- CreateIndex
CREATE INDEX "equipment_inventories_current_consumer_account_id_idx" ON "equipment_inventories"("current_consumer_account_id");

-- CreateIndex
CREATE INDEX "equipment_inventories_product_id_idx" ON "equipment_inventories"("product_id");

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_assigned_org_id_fkey" FOREIGN KEY ("assigned_org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_distributor_org_id_fkey" FOREIGN KEY ("distributor_org_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_inventories" ADD CONSTRAINT "equipment_inventories_current_consumer_account_id_fkey" FOREIGN KEY ("current_consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS
ALTER TABLE "equipment_inventories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_inventories" FORCE ROW LEVEL SECURITY;

CREATE POLICY "equipment_inventories_support_all" ON "equipment_inventories"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "equipment_inventories_gestor_isolation" ON "equipment_inventories"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "distributor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "distributor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "equipment_inventories_integrator_isolation" ON "equipment_inventories"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "equipment_inventories_system_all" ON "equipment_inventories"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

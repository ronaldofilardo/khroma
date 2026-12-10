-- CreateEnum
CREATE TYPE "margin_config_status" AS ENUM ('RASCUNHO', 'ATIVO', 'ARQUIVADO');

-- AlterTable
ALTER TABLE "charge_item_contract_items" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "comodato_charges" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "comodato_installments" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "equipment_combos" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "equipment_dispatch_documents" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "equipment_movements" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "equipment_request_fulfillments" ALTER COLUMN "id" DROP DEFAULT;

-- CreateTable
CREATE TABLE "integrator_margin_configs" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "consumer_account_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "khroma_license_price" DECIMAL(12,2) NOT NULL,
    "comodato_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "monthly_services_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "margin_percent" DECIMAL(5,2) NOT NULL,
    "margin_amount" DECIMAL(12,2) NOT NULL,
    "final_client_amount" DECIMAL(12,2) NOT NULL,
    "second_installment_amount" DECIMAL(12,2),
    "second_installment_details" JSONB,
    "status" "margin_config_status" NOT NULL DEFAULT 'RASCUNHO',
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "integrator_margin_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integrator_margin_service_items" (
    "id" UUID NOT NULL,
    "margin_config_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "product_name" VARCHAR(160) NOT NULL,
    "license_price" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integrator_margin_service_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "integrator_margin_configs_organization_id_consumer_account__idx" ON "integrator_margin_configs"("organization_id", "consumer_account_id");

-- CreateIndex
CREATE INDEX "integrator_margin_configs_consumer_account_id_idx" ON "integrator_margin_configs"("consumer_account_id");

-- CreateIndex
CREATE INDEX "integrator_margin_configs_status_idx" ON "integrator_margin_configs"("status");

-- CreateIndex
CREATE UNIQUE INDEX "integrator_margin_configs_organization_id_consumer_account__key" ON "integrator_margin_configs"("organization_id", "consumer_account_id", "product_id", "status");

-- CreateIndex
CREATE INDEX "integrator_margin_service_items_margin_config_id_idx" ON "integrator_margin_service_items"("margin_config_id");

-- AddForeignKey
ALTER TABLE "integrator_margin_configs" ADD CONSTRAINT "integrator_margin_configs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integrator_margin_configs" ADD CONSTRAINT "integrator_margin_configs_consumer_account_id_fkey" FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integrator_margin_configs" ADD CONSTRAINT "integrator_margin_configs_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integrator_margin_service_items" ADD CONSTRAINT "integrator_margin_service_items_margin_config_id_fkey" FOREIGN KEY ("margin_config_id") REFERENCES "integrator_margin_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integrator_margin_service_items" ADD CONSTRAINT "integrator_margin_service_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

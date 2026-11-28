-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "commission_percent" DECIMAL(5,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "product_company_links" ADD COLUMN     "repass_amount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "product_participations" ADD COLUMN     "share_amount" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "comodato_months" INTEGER,
ADD COLUMN     "has_comodato" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_hardware" BOOLEAN NOT NULL DEFAULT false;

-- CreateEnum
CREATE TYPE "service_link_kind" AS ENUM ('OBRIGATORIO', 'OPCIONAL');

-- CreateTable
CREATE TABLE "product_service_links" (
    "id" UUID NOT NULL,
    "hardware_id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "kind" "service_link_kind" NOT NULL DEFAULT 'OPCIONAL',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_service_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_service_links_hardware_id_service_id_key" ON "product_service_links"("hardware_id", "service_id");

-- CreateIndex
CREATE INDEX "product_service_links_hardware_id_idx" ON "product_service_links"("hardware_id");

-- CreateIndex
CREATE INDEX "product_service_links_service_id_idx" ON "product_service_links"("service_id");

-- AddForeignKey
ALTER TABLE "product_service_links" ADD CONSTRAINT "product_service_links_hardware_id_fkey" FOREIGN KEY ("hardware_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_service_links" ADD CONSTRAINT "product_service_links_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

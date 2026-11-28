-- CreateEnum
CREATE TYPE "equipment_request_status" AS ENUM ('PENDENTE', 'ATENDIDO', 'RECUSADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "equipment_request_destination" AS ENUM ('GESTOR_DISTRIBUIDOR', 'SUPORTE_CENTRAL');

-- CreateTable
CREATE TABLE "equipment_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requester_org_id" UUID NOT NULL,
    "destination" "equipment_request_destination" NOT NULL,
    "target_org_id" UUID,
    "product_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "notes" TEXT,
    "status" "equipment_request_status" NOT NULL DEFAULT 'PENDENTE',
    "response_notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_by" UUID,
    "resolved_at" TIMESTAMPTZ(3),

    CONSTRAINT "equipment_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "equipment_requests_requester_org_id_status_idx" ON "equipment_requests"("requester_org_id", "status");

-- CreateIndex
CREATE INDEX "equipment_requests_target_org_id_status_idx" ON "equipment_requests"("target_org_id", "status");

-- CreateIndex
CREATE INDEX "equipment_requests_product_id_idx" ON "equipment_requests"("product_id");

-- AddForeignKey
ALTER TABLE "equipment_requests" ADD CONSTRAINT "equipment_requests_requester_org_id_fkey" FOREIGN KEY ("requester_org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_requests" ADD CONSTRAINT "equipment_requests_target_org_id_fkey" FOREIGN KEY ("target_org_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipment_requests" ADD CONSTRAINT "equipment_requests_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

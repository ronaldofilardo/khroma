-- CreateEnum
CREATE TYPE "equipment_batch_status" AS ENUM ('ABERTO', 'EM_RECEBIMENTO', 'CONCLUIDO', 'CANCELADO');

-- AlterEnum
ALTER TYPE "user_role" ADD VALUE 'ESTOQUISTA';

-- AlterTable
ALTER TABLE "equipment_batches" ADD COLUMN "status" "equipment_batch_status" NOT NULL DEFAULT 'ABERTO',
ADD COLUMN "expected_quantity" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "equipment_batches_status_idx" ON "equipment_batches"("status");

-- CreateEnum
CREATE TYPE "activation_status" AS ENUM ('AGUARDANDO_PAGAMENTO', 'ATIVO', 'BLOQUEADO', 'DESATIVADO');
CREATE TYPE "activation_confirmed_by" AS ENUM ('GATEWAY', 'SUPORTE_MANUAL', 'INTEGRADOR_OWN');

-- AlterTable contract_items
ALTER TABLE "contract_items"
  ADD COLUMN "activation_status" "activation_status" NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
  ADD COLUMN "payment_confirmed_at" TIMESTAMPTZ(3),
  ADD COLUMN "confirmed_by" "activation_confirmed_by",
  ADD COLUMN "confirmation_reason" VARCHAR(500),
  ADD COLUMN "disabled_reason" VARCHAR(500);

-- Garantir que todos os contract_items legados recebam AGUARDANDO_PAGAMENTO
UPDATE "contract_items" SET "activation_status" = 'AGUARDANDO_PAGAMENTO';

-- AlterTable charges
ALTER TABLE "charges"
  ADD COLUMN "confirmed_by" "activation_confirmed_by",
  ADD COLUMN "confirmation_reason" VARCHAR(500);

-- AlterTable equipment_inventories
ALTER TABLE "equipment_inventories"
  ADD COLUMN "activation_status" "activation_status";

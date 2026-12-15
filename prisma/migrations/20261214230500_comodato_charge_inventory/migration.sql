-- CreateEnum
CREATE TYPE "comodato_inventory_link_status" AS ENUM ('RESERVED', 'ACTIVE', 'REPLACED_RMA', 'RELEASED');

-- CreateTable
CREATE TABLE "comodato_charge_inventories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "comodato_charge_id" UUID NOT NULL,
    "inventory_id" UUID NOT NULL,
    "status" "comodato_inventory_link_status" NOT NULL DEFAULT 'RESERVED',
    "linked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "replaced_at" TIMESTAMPTZ(3),

    CONSTRAINT "comodato_charge_inventories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "comodato_charge_inventories_comodato_charge_id_inventory_id_key" ON "comodato_charge_inventories"("comodato_charge_id", "inventory_id");

-- CreateIndex
CREATE INDEX "comodato_charge_inventories_inventory_id_status_idx" ON "comodato_charge_inventories"("inventory_id", "status");

-- AddForeignKey
ALTER TABLE "comodato_charge_inventories" ADD CONSTRAINT "comodato_charge_inventories_comodato_charge_id_fkey" FOREIGN KEY ("comodato_charge_id") REFERENCES "comodato_charges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comodato_charge_inventories" ADD CONSTRAINT "comodato_charge_inventories_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "equipment_inventories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

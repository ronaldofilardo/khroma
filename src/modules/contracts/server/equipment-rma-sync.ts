import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import {
  calculateRmaComodatoTransfer,
  validateRmaSerials,
} from '@/modules/equipment/domain/rma-comodato-rules';
import { recordEquipmentMovements } from '@/modules/equipment/server/equipment-movement-ledger';
import { transferComodatoLinksOnRma } from '@/modules/billing/server/comodato-inventory-sync';

export function assertRmaSerialsDistinct(oldSerial: string | null, newSerial: string | null): void {
  if (!oldSerial || !newSerial) return;
  const serialCheck = validateRmaSerials(oldSerial, newSerial);
  if (!serialCheck.valid) {
    throw new ValidationError(serialCheck.error ?? 'Seriais RMA inválidos.');
  }
}

export async function syncRmaEquipmentInventory(
  tx: TenantTransaction,
  input: {
    readonly oldSerial: string | null;
    readonly newSerial: string | null;
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly actorId: string;
  },
): Promise<void> {
  if (!input.oldSerial || !tx.equipmentInventory) return;
  assertRmaSerialsDistinct(input.oldSerial, input.newSerial);

  const oldInv = await tx.equipmentInventory.findUnique({
    where: { serialNumber: input.oldSerial },
    select: {
      id: true,
      assignedOrgId: true,
      currentConsumerAccountId: true,
      comodatoMonthsTotal: true,
      comodatoMonthsElapsed: true,
    },
  });

  const oldUpdated = await tx.equipmentInventory.updateMany({
    where: {
      serialNumber: input.oldSerial,
      assignedOrgId: input.organizationId,
      currentConsumerAccountId: input.consumerAccountId,
    },
    data: {
      status: 'RMA_DEFEITO',
      currentConsumerAccountId: null,
      installedAt: null,
      activationStatus: null,
      replacedBySerial: input.newSerial ?? null,
      updatedBy: input.actorId,
    },
  });

  if (oldUpdated?.count === 1 && oldInv && oldInv.assignedOrgId === input.organizationId) {
    if (typeof tx.equipmentMovement?.createMany === 'function') {
      await recordEquipmentMovements(tx, [
        {
          inventoryId: oldInv.id,
          fromStatus: 'INSTALADO',
          toStatus: 'RMA_DEFEITO',
          fromOrgId: input.organizationId,
          toOrgId: input.organizationId,
          actorId: input.actorId,
          reason: input.newSerial ? `RMA substituído por ${input.newSerial}` : 'Equipamento marcado como RMA_DEFEITO',
        },
      ]);
    }
    await tx.equipmentInventory.updateMany({
      where: { parentInventoryId: oldInv.id, assignedOrgId: input.organizationId },
      data: {
        parentInventoryId: null,
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
        installedAt: null,
        activationStatus: null,
        updatedBy: input.actorId,
      },
    });

    if (input.newSerial) {
      const transfer = calculateRmaComodatoTransfer(oldInv.comodatoMonthsTotal, oldInv.comodatoMonthsElapsed);
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: input.newSerial, assignedOrgId: input.organizationId },
        data: { replacesSerial: input.oldSerial, comodatoMonthsTotal: transfer.newMonthsTotal, comodatoMonthsElapsed: transfer.newMonthsElapsed, updatedBy: input.actorId },
      });
      const newInv = await tx.equipmentInventory.findUnique({ where: { serialNumber: input.newSerial }, select: { id: true } });
      if (newInv) await transferComodatoLinksOnRma(tx, { oldInventoryId: oldInv.id, newInventoryId: newInv.id, now: new Date() });
    }
  }
}

import type { TenantTransaction } from '@/server/tenant-transaction';

export type CreateEquipmentInput = {
  readonly serialNumber: string;
  readonly productId: string;
  readonly assignedOrgId: string;
  readonly comodatoMonthsTotal?: number;
};

export async function findEquipmentBySerial(
  tx: TenantTransaction,
  serialNumber: string,
) {
  return tx.equipmentInventory.findUnique({
    where: { serialNumber },
    include: {
      product: { select: { id: true, code: true, name: true, isHardware: true } },
      assignedOrg: { select: { id: true, name: true, kind: true } },
      currentConsumerAccount: { select: { id: true, name: true } },
    },
  });
}

export async function createEquipmentRecord(
  tx: TenantTransaction,
  input: CreateEquipmentInput,
) {
  return tx.equipmentInventory.create({
    data: {
      serialNumber: input.serialNumber.trim(),
      productId: input.productId,
      assignedOrgId: input.assignedOrgId,
      comodatoMonthsTotal: input.comodatoMonthsTotal ?? 24,
      comodatoMonthsElapsed: 0,
      status: 'CONSIGNADO_INTEGRADOR',
    },
  });
}

export async function executeRmaTransfer(
  tx: TenantTransaction,
  oldSerial: string,
  newSerial: string,
  remainingMonths: number,
  elapsedMonths: number,
) {
  await tx.equipmentInventory.update({
    where: { serialNumber: oldSerial },
    data: {
      status: 'RMA_DEFEITO',
      replacedBySerial: newSerial,
    },
  });

  return tx.equipmentInventory.update({
    where: { serialNumber: newSerial },
    data: {
      replacesSerial: oldSerial,
      comodatoMonthsTotal: remainingMonths + elapsedMonths,
      comodatoMonthsElapsed: elapsedMonths,
    },
  });
}


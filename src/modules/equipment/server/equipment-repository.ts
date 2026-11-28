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

export async function assignEquipmentToConsumer(
  tx: TenantTransaction,
  serialNumber: string,
  consumerAccountId: string,
) {
  return tx.equipmentInventory.update({
    where: { serialNumber },
    data: {
      currentConsumerAccountId: consumerAccountId,
      status: 'INSTALADO',
      installedAt: new Date(),
    },
  });
}

export async function detachEquipmentFromConsumer(
  tx: TenantTransaction,
  serialNumber: string,
) {
  return tx.equipmentInventory.update({
    where: { serialNumber },
    data: {
      currentConsumerAccountId: null,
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

export async function listAllEquipment(tx: TenantTransaction) {
  return tx.equipmentInventory.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      product: { select: { code: true, name: true } },
      assignedOrg: { select: { name: true } },
      currentConsumerAccount: { select: { name: true } },
    },
  });
}

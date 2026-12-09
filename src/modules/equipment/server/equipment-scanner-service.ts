import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateBatchScanAvailability,
  validateScannedSerial,
} from '../domain/scanner-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';

type ScanSerialServiceInput = {
  readonly batchId: string;
  readonly rawSerial: string;
  readonly productId?: string;
};

export async function scanEquipmentSerialToBatch(
  session: Session,
  input: ScanSerialServiceInput,
) {
  assertAuthorized(session, 'equipment:stock-entry');

  return executeTenantTransaction(session, 'equipment:stock-entry', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`
        SELECT "id" FROM "equipment_batches"
        WHERE "id" = ${input.batchId}::uuid
        FOR UPDATE
      `;
    }
    const batchRecord = await tx.equipmentBatch.findUnique({
      where: { id: input.batchId },
      include: { _count: { select: { inventories: true } } },
    });
    if (!batchRecord) throw new Error('Lote de equipamento não encontrado.');

    const availability = validateBatchScanAvailability({
      status: batchRecord.status,
      expectedQuantity: batchRecord.expectedQuantity,
      registeredCount: batchRecord._count.inventories,
    });
    if (!availability.canScan) throw new Error(availability.error);

    const serialCheck = validateScannedSerial(input.rawSerial);
    if (!serialCheck.valid) throw new Error(serialCheck.error);

    const existingSerial = await tx.equipmentInventory.findUnique({
      where: { serialNumber: serialCheck.serial },
      select: { id: true, batchId: true },
    });
    if (existingSerial) {
      if (existingSerial.batchId === batchRecord.id) {
        throw new Error(`Número de série ${serialCheck.serial} já foi registrado neste lote.`);
      }
      throw new Error(`Número de série ${serialCheck.serial} já está cadastrado no sistema.`);
    }

    const resolvedProductId = input.productId || batchRecord.productId;
    if (!resolvedProductId) {
      throw new Error('Lote sem produto associado. Selecione o produto de hardware para registrar os seriais.');
    }

    if (!batchRecord.productId) {
      await tx.equipmentBatch.update({
        where: { id: batchRecord.id },
        data: { productId: resolvedProductId, updatedBy: session.userId },
      });
    }

    const inventory = await tx.equipmentInventory.create({
      data: {
        serialNumber: serialCheck.serial,
        productId: resolvedProductId,
        batchId: batchRecord.id,
        status: 'EM_ESTOQUE',
        createdBy: session.userId,
      },
    });

    if (typeof tx.equipmentMovement?.createMany === 'function') {
      await recordEquipmentMovements(tx, [
        {
          inventoryId: inventory.id,
          fromStatus: null,
          toStatus: 'EM_ESTOQUE',
          toOrgId: session.organizationId,
          actorId: session.userId,
          reason: 'Entrada de serial via scanner de lote',
        },
      ]);
    }

    const newCount = batchRecord._count.inventories + 1;
    const isCompleted = newCount >= batchRecord.expectedQuantity;
    const nextStatus = isCompleted ? 'CONCLUIDO' : 'EM_RECEBIMENTO';

    if (batchRecord.status !== nextStatus) {
      await tx.equipmentBatch.update({
        where: { id: batchRecord.id },
        data: { status: nextStatus, updatedBy: session.userId },
      });
    }

    return {
      inventoryId: inventory.id,
      serialNumber: inventory.serialNumber,
      registeredCount: newCount,
      expectedQuantity: batchRecord.expectedQuantity,
      isCompleted,
    };
  });
}

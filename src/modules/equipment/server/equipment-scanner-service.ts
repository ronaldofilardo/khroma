import { executeTenantTransaction, setEquipmentBatchContext } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import {
  validateBatchScanAvailability,
  validateScannedSerial,
} from '../domain/scanner-rules';
import { persistScannedInventoryAndProgress } from './equipment-scanner-persist';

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
    await setEquipmentBatchContext(tx, input.batchId);
    const batchRecord = await tx.equipmentBatch.findUnique({
      where: { id: input.batchId },
      include: { _count: { select: { inventories: true } } },
    });
    if (!batchRecord) throw new NotFoundError('Lote de equipamento não encontrado.');

    const availability = validateBatchScanAvailability({
      status: batchRecord.status,
      expectedQuantity: batchRecord.expectedQuantity,
      registeredCount: batchRecord._count.inventories,
    });
    if (!availability.canScan) throw new ConflictError(availability.error ?? 'Lote indisponível para leitura.');

    const serialCheck = validateScannedSerial(input.rawSerial);
    if (!serialCheck.valid) throw new ValidationError(serialCheck.error ?? 'Número de série inválido.');

    const existingSerial = await tx.equipmentInventory.findUnique({
      where: { serialNumber: serialCheck.serial },
      select: { id: true, batchId: true },
    });
    if (existingSerial) {
      if (existingSerial.batchId === batchRecord.id) {
        throw new ConflictError(`Número de série ${serialCheck.serial} já foi registrado neste lote.`);
      }
      throw new ConflictError(`Número de série ${serialCheck.serial} já está cadastrado no sistema.`);
    }

    return persistScannedInventoryAndProgress(tx, session, {
      batch: batchRecord,
      serial: serialCheck.serial,
      productId: input.productId,
    });
  });
}

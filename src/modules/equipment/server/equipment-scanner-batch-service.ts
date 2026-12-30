import { executeTenantTransaction, setEquipmentBatchContext } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import {
  validateBatchScanAvailability,
  validateScannedSerial,
} from '../domain/scanner-rules';
import { persistScannedInventoryAndProgress } from './equipment-scanner-persist';

type BatchSerialEntryInput = {
  readonly serialNumber: string;
  readonly productId?: string;
};

/**
 * Registra múltiplos seriais em uma única transação atômica (tudo ou nada).
 * Evita preenchimento parcial do lote quando há duplicidade ou erro no meio da lista.
 */
export async function scanEquipmentSerialsAtomically(
  session: Session,
  batchId: string,
  entries: readonly BatchSerialEntryInput[],
): Promise<{ readonly addedCount: number }> {
  assertAuthorized(session, 'equipment:stock-entry');

  return executeTenantTransaction(session, 'equipment:stock-entry', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`
        SELECT "id" FROM "equipment_batches"
        WHERE "id" = ${batchId}::uuid
        FOR UPDATE
      `;
    }
    await setEquipmentBatchContext(tx, batchId);
    const batchRecord = await tx.equipmentBatch.findUnique({
      where: { id: batchId },
      include: { _count: { select: { inventories: true } } },
    });
    if (!batchRecord) throw new NotFoundError('Lote de equipamento não encontrado.');

    let registeredCount = batchRecord._count.inventories;
    let currentStatus = batchRecord.status;
    let currentProductId = batchRecord.productId;
    const seen = new Set<string>();

    for (const entry of entries) {
      const availability = validateBatchScanAvailability({
        status: currentStatus,
        expectedQuantity: batchRecord.expectedQuantity,
        registeredCount,
      });
      if (!availability.canScan) throw new ConflictError(availability.error ?? 'Lote indisponível.');

      const check = validateScannedSerial(entry.serialNumber);
      if (!check.valid) throw new ValidationError(check.error ?? 'Número de série inválido.');
      if (seen.has(check.serial)) {
        throw new ConflictError(`Número de série ${check.serial} repetido na lista enviada.`);
      }
      seen.add(check.serial);

      const existing = await tx.equipmentInventory.findUnique({
        where: { serialNumber: check.serial },
        select: { id: true, batchId: true },
      });
      if (existing) {
        throw new ConflictError(
          existing.batchId === batchRecord.id
            ? `Número de série ${check.serial} já foi registrado neste lote.`
            : `Número de série ${check.serial} já está cadastrado no sistema.`,
        );
      }

      const saved = await persistScannedInventoryAndProgress(tx, session, {
        batch: { ...batchRecord, status: currentStatus, productId: currentProductId, _count: { inventories: registeredCount } },
        serial: check.serial,
        productId: entry.productId,
      });
      registeredCount = saved.registeredCount;
      currentStatus = saved.isCompleted ? 'CONCLUIDO' : 'EM_RECEBIMENTO';
      currentProductId = currentProductId ?? entry.productId ?? null;
    }

    return { addedCount: entries.length };
  });
}

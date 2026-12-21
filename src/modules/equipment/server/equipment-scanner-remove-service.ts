import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

async function cleanupInitialScanMovement(
  tx: TenantTransaction,
  batchId: string,
  serialNumber: string,
): Promise<void> {
  if (typeof tx.equipmentInventory.findFirst !== 'function') return;
  if (typeof tx.equipmentMovement?.deleteMany !== 'function') return;

  const target = await tx.equipmentInventory.findFirst({
    where: { batchId, serialNumber, status: 'EM_ESTOQUE' },
    select: { id: true, _count: { select: { movements: true, fulfillments: true } } },
  });
  if (!target) return;

  if ((target._count?.fulfillments ?? 0) > 0 || (target._count?.movements ?? 0) > 1) {
    throw new Error('Serial já movimentado não pode ser removido do lote.');
  }
  await tx.equipmentMovement.deleteMany({
    where: { inventoryId: target.id, fromStatus: null, toStatus: 'EM_ESTOQUE' },
  });
}

export async function removeScannedSerialFromBatch(
  session: Session,
  input: { readonly batchId: string; readonly serialNumber: string },
) {
  assertAuthorized(session, 'equipment:stock-entry');

  return executeTenantTransaction(session, 'equipment:stock-entry', async (tx) => {
    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT id FROM "equipment_batches" WHERE id = ${input.batchId}::uuid FOR UPDATE`;
    }
    const batch = typeof tx.equipmentBatch.findUnique === 'function'
      ? await tx.equipmentBatch.findUnique({ where: { id: input.batchId }, select: { id: true, status: true } })
      : null;
    if (batch?.status === 'CANCELADO') {
      throw new Error('Lote cancelado não permite alteração de seriais.');
    }
    if (batch?.status === 'CONCLUIDO') {
      throw new Error('Lote concluído não permite alteração de seriais.');
    }

    await cleanupInitialScanMovement(tx, input.batchId, input.serialNumber);

    const deleted = await tx.equipmentInventory.deleteMany({
      where: { batchId: input.batchId, serialNumber: input.serialNumber, status: 'EM_ESTOQUE' },
    });
    if (deleted.count > 0) {
      const remaining = typeof tx.equipmentInventory.count === 'function'
        ? await tx.equipmentInventory.count({ where: { batchId: input.batchId } })
        : 1;
      await tx.equipmentBatch.update({
        where: { id: input.batchId },
        data: { status: remaining === 0 ? 'ABERTO' : 'EM_RECEBIMENTO', updatedBy: session.userId },
      });
    }
    return { removedCount: deleted.count };
  });
}

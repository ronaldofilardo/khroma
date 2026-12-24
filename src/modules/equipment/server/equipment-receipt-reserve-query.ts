import type { Prisma } from '@prisma/client';

/** Grava reservedForRequestId para impedir que outros despachos do Gestor consumam o serial. */
export async function reserveInventoriesForOriginRequest(
  tx: Prisma.TransactionClient,
  originRequestId: string,
  inventoryIds: readonly string[],
  actorId: string,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.equipmentInventory?.updateMany !== 'function') return;
  await tx.equipmentInventory.updateMany({
    where: { id: { in: [...inventoryIds] }, status: 'ESTOQUE_GESTOR' },
    data: { reservedForRequestId: originRequestId, updatedBy: actorId },
  });
}

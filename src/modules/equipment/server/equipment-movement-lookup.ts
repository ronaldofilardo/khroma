import type { Prisma } from '@prisma/client';

type MovementLookupTx = Pick<Prisma.TransactionClient, 'equipmentMovement'>;

/**
 * Busca o `requestId` do último movimento de despacho para cada equipamento,
 * garantindo que despachos avulsos (`requestId: null`) não herdem pedidos
 * de ciclos anteriores pós-devolução/RMA.
 */
export async function findLatestDispatchRequestByInventory(
  tx: MovementLookupTx,
  inventoryIds: readonly string[],
  dispatchStatus: 'EM_TRANSITO_GESTOR' | 'EM_TRANSITO_INTEGRADOR',
): Promise<ReadonlyMap<string, string | null>> {
  const result = new Map<string, string | null>();
  if (inventoryIds.length === 0 || typeof tx.equipmentMovement.findMany !== 'function') {
    return result;
  }

  const movements = await tx.equipmentMovement.findMany({
    where: {
      inventoryId: { in: [...inventoryIds] },
      toStatus: dispatchStatus,
    },
    orderBy: { occurredAt: 'desc' },
    select: { inventoryId: true, requestId: true },
  });

  for (const mov of movements) {
    if (!result.has(mov.inventoryId)) {
      result.set(mov.inventoryId, mov.requestId ?? null);
    }
  }
  return result;
}

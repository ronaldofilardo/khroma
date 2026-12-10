import type { Prisma } from '@prisma/client';

type MovementLookupTx = Pick<Prisma.TransactionClient, 'equipmentMovement'>;

export type LatestDispatchOrigin = {
  readonly requestId: string | null;
  readonly fromOrgId: string | null;
};

/**
 * Busca `requestId` e `fromOrgId` do último movimento de despacho para cada equipamento,
 * preservando a origem real no recebimento e isolando ciclos pós-devolução.
 */
export async function findLatestDispatchOriginByInventory(
  tx: MovementLookupTx,
  inventoryIds: readonly string[],
  dispatchStatus: 'EM_TRANSITO_GESTOR' | 'EM_TRANSITO_INTEGRADOR',
): Promise<ReadonlyMap<string, LatestDispatchOrigin>> {
  const result = new Map<string, LatestDispatchOrigin>();
  if (inventoryIds.length === 0 || typeof tx.equipmentMovement?.findMany !== 'function') {
    return result;
  }

  const movements = await tx.equipmentMovement.findMany({
    where: {
      inventoryId: { in: [...inventoryIds] },
      toStatus: dispatchStatus,
    },
    orderBy: { occurredAt: 'desc' },
    select: { inventoryId: true, requestId: true, fromOrgId: true },
  });

  for (const mov of movements) {
    if (!result.has(mov.inventoryId)) {
      result.set(mov.inventoryId, {
        requestId: mov.requestId ?? null,
        fromOrgId: mov.fromOrgId ?? null,
      });
    }
  }
  return result;
}

export async function findLatestDispatchRequestByInventory(
  tx: MovementLookupTx,
  inventoryIds: readonly string[],
  dispatchStatus: 'EM_TRANSITO_GESTOR' | 'EM_TRANSITO_INTEGRADOR',
): Promise<ReadonlyMap<string, string | null>> {
  const origins = await findLatestDispatchOriginByInventory(tx, inventoryIds, dispatchStatus);
  return new Map([...origins.entries()].map(([id, origin]) => [id, origin.requestId]));
}

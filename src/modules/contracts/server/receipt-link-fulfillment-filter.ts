import type { TenantTransaction } from '@/server/tenant-transaction';

export type FulfillmentWithRequest = {
  readonly inventoryId: string;
  readonly dispatchedAt?: Date;
  readonly request: {
    readonly contractItemId: string | null;
    readonly consumerAccountId: string | null;
  };
};

/**
 * Filtra fulfillments que pertencem ao ciclo atual do equipamento, descartando
 * vínculos anteriores a uma devolução ao estoque (`ESTOQUE_GESTOR` / `EM_ESTOQUE`).
 */
export async function filterActiveFulfillments(
  tx: TenantTransaction,
  inventoryIds: readonly string[],
  fulfillments: readonly FulfillmentWithRequest[],
): Promise<Map<string, { readonly contractItemId: string; readonly consumerAccountId: string }>> {
  const lastReturnByInventory = new Map<string, number>();

  if (inventoryIds.length > 0 && typeof tx.equipmentMovement?.findMany === 'function') {
    const returns = await tx.equipmentMovement.findMany({
      where: {
        inventoryId: { in: [...inventoryIds] },
        toStatus: { in: ['ESTOQUE_GESTOR', 'EM_ESTOQUE'] },
      },
      orderBy: { occurredAt: 'desc' },
      select: { inventoryId: true, occurredAt: true },
    });
    for (const row of returns) {
      if (!lastReturnByInventory.has(row.inventoryId)) {
        lastReturnByInventory.set(row.inventoryId, row.occurredAt.getTime());
      }
    }
  }

  const requestByInventory = new Map<string, { readonly contractItemId: string; readonly consumerAccountId: string }>();
  for (const fulfillment of fulfillments) {
    const { contractItemId, consumerAccountId } = fulfillment.request;
    if (contractItemId === null || consumerAccountId === null) continue;
    const lastReturnMs = lastReturnByInventory.get(fulfillment.inventoryId);
    const dispatchedMs = fulfillment.dispatchedAt?.getTime();
    if (lastReturnMs !== undefined && dispatchedMs !== undefined && dispatchedMs <= lastReturnMs) {
      continue;
    }
    if (!requestByInventory.has(fulfillment.inventoryId)) {
      requestByInventory.set(fulfillment.inventoryId, { contractItemId, consumerAccountId });
    }
  }
  return requestByInventory;
}

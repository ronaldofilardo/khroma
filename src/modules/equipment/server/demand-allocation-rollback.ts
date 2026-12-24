import type { TenantTransaction } from '@/server/tenant-transaction';

type BatchPoRef = {
  readonly purchaseOrderId?: string | null;
  readonly purchaseOrderLineId?: string | null;
};

async function syncPurchaseOrderStatusAfterRollback(
  tx: TenantTransaction,
  actorId: string,
  purchaseOrderId: string | null | undefined,
): Promise<void> {
  if (!purchaseOrderId || typeof tx.purchaseOrderLine?.findMany !== 'function') return;

  const lines = await tx.purchaseOrderLine.findMany({
    where: { purchaseOrderId },
    select: { quantity: true, receivedQuantity: true },
  });
  const allReceived = lines.length > 0 && lines.every((entry) => entry.receivedQuantity >= entry.quantity);
  const anyReceived = lines.some((entry) => entry.receivedQuantity > 0);
  const nextPoStatus = allReceived ? 'RECEBIDO' : anyReceived ? 'RECEBIMENTO_PARCIAL' : 'ENVIADO';

  await tx.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: nextPoStatus, updatedBy: actorId },
  });
}

/**
 * Reverte a reserva FIFO de demanda e o progresso da ordem de compra
 * quando um serial bipado é estornado antes de ser movimentado.
 */
export async function rollbackDemandAllocationOnRemoval(
  tx: TenantTransaction,
  actorId: string,
  batch: BatchPoRef | null,
  inventoryId: string,
): Promise<void> {
  if (typeof tx.demandAllocation?.updateMany === 'function') {
    await tx.demandAllocation.updateMany({
      where: { inventoryId, status: 'RESERVADA' },
      data: { status: 'PREVISTA', inventoryId: null, updatedBy: actorId },
    });
  }

  const lineId = batch?.purchaseOrderLineId;
  if (!lineId || typeof tx.purchaseOrderLine?.findUnique !== 'function') return;

  const line = await tx.purchaseOrderLine.findUnique({
    where: { id: lineId },
    select: { id: true, receivedQuantity: true },
  });
  if (!line || line.receivedQuantity <= 0) return;

  await tx.purchaseOrderLine.update({
    where: { id: lineId },
    data: { receivedQuantity: line.receivedQuantity - 1 },
  });
  await syncPurchaseOrderStatusAfterRollback(tx, actorId, batch?.purchaseOrderId);
}

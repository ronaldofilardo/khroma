import type { Prisma } from '@prisma/client';

export async function updatePurchaseOrderProgress(
  tx: Prisma.TransactionClient,
  purchaseOrderId: string | null,
  purchaseOrderLineId: string,
): Promise<void> {
  if (typeof tx.purchaseOrderLine?.update !== 'function') return;
  const updatedLine = await tx.purchaseOrderLine.update({
    where: { id: purchaseOrderLineId },
    data: { receivedQuantity: { increment: 1 } },
    select: { quantity: true, receivedQuantity: true },
  });
  if (!purchaseOrderId) return;
  if (updatedLine && updatedLine.receivedQuantity < updatedLine.quantity) {
    const partialData = { status: 'RECEBIMENTO_PARCIAL' as const };
    if (typeof tx.purchaseOrder?.updateMany === 'function') {
      await tx.purchaseOrder.updateMany({ where: { id: purchaseOrderId, status: { not: 'RECEBIMENTO_PARCIAL' } }, data: partialData });
      return;
    }
    await tx.purchaseOrder.update({ where: { id: purchaseOrderId }, data: partialData });
    return;
  }
  if (typeof tx.purchaseOrderLine?.findMany !== 'function') return;
  const lines = await tx.purchaseOrderLine.findMany({
    where: { purchaseOrderId },
    select: { quantity: true, receivedQuantity: true },
  });
  const allReceived = lines.length > 0 && lines.every((line) => line.receivedQuantity >= line.quantity);
  await tx.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: allReceived ? 'RECEBIDO' : 'RECEBIMENTO_PARCIAL' },
  });
}

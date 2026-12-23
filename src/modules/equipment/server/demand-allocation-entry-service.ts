import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import {
  buildScanAllocationFeedback,
  type ScanAllocationFeedback,
} from './demand-allocation-feedback';

export type { ScanAllocationFeedback };

type BatchRef = {
  readonly id: string;
  readonly purchaseOrderId: string | null;
  readonly purchaseOrderLineId: string | null;
};

/**
 * Reserva a 1ª DemandAllocation PREVISTA (FIFO + priorityRank) usando FOR UPDATE SKIP LOCKED,
 * incrementa receivedQuantity na linha e atualiza o status do PurchaseOrder.
 */
export async function reserveDemandAllocationOnScan(
  tx: Prisma.TransactionClient,
  session: Session,
  batch: BatchRef,
  inventoryId: string,
): Promise<ScanAllocationFeedback | null> {
  if (!batch.purchaseOrderLineId || typeof tx.demandAllocation?.findFirst !== 'function') {
    return null;
  }

  const candidateId = await lockNextPlannedAllocationId(tx, batch.purchaseOrderLineId);
  await updatePurchaseOrderProgress(tx, batch.purchaseOrderId, batch.purchaseOrderLineId);
  if (!candidateId) return null;

  const updated = await tx.demandAllocation.update({
    where: { id: candidateId },
    data: { status: 'RESERVADA', inventoryId, updatedBy: session.userId },
    select: {
      id: true,
      equipmentRequest: {
        select: {
          requestCode: true,
          requesterOrg: { select: { name: true, isDistributor: true, manager: { select: { name: true } } } },
          consumerAccount: { select: { name: true } },
          originRequest: {
            select: {
              requesterOrg: { select: { name: true, manager: { select: { name: true } } } },
              consumerAccount: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  return buildScanAllocationFeedback(session, updated.id, updated.equipmentRequest);
}

async function lockNextPlannedAllocationId(
  tx: Prisma.TransactionClient,
  purchaseOrderLineId: string,
): Promise<string | null> {
  if (typeof tx.$queryRaw === 'function') {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "demand_allocations"
      WHERE "purchase_order_line_id" = ${purchaseOrderLineId}::uuid
        AND "status" = 'PREVISTA'::"demand_allocation_status"
      ORDER BY "priority_rank" ASC, "created_at" ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    `;
    return locked[0]?.id ?? null;
  }
  const fallback = await tx.demandAllocation.findFirst({
    where: { purchaseOrderLineId, status: 'PREVISTA' },
    orderBy: [{ priorityRank: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });
  return fallback?.id ?? null;
}

async function updatePurchaseOrderProgress(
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

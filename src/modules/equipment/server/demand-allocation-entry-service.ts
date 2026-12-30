import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { hasRolePermission } from '@/server/role-permissions';
import { updatePurchaseOrderProgress } from './demand-allocation-purchase-order-service';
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
  if (!batch.purchaseOrderLineId || typeof tx.demandAllocation?.findFirst !== 'function') return null;

  const candidateId = await lockNextPlannedAllocationId(tx, batch.purchaseOrderLineId);
  await updatePurchaseOrderProgress(tx, batch.purchaseOrderId, batch.purchaseOrderLineId);
  if (!candidateId) return null;

  const where = { id: candidateId };
  const data = { status: 'RESERVADA' as const, inventoryId, updatedBy: session.userId };
  if (hasRolePermission(session.role, 'equipment:stock-read')) {
    const updated = await tx.demandAllocation.update({
      where,
      data,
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

  const updated = await tx.demandAllocation.update({
    where,
    data,
    select: { id: true, equipmentRequest: { select: { requestCode: true } } },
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

import type { Prisma } from '@prisma/client';
import { executeSystemTransaction } from '@/server/tenant-transaction';

type PendingQueueRow = {
  readonly id: string;
  readonly quantity: number;
  readonly _count: { readonly fulfillments: number };
  readonly demandAllocations: readonly { readonly id: string; readonly status: string }[];
};

function buildQueueSlots(rows: readonly PendingQueueRow[]): { requestId: string; previstaId: string | null }[] {
  const slots: { requestId: string; previstaId: string | null }[] = [];
  for (const reqRow of rows) {
    const reservedCount = reqRow.demandAllocations.filter((al) => al.status === 'RESERVADA').length;
    const needed = Math.max(0, reqRow.quantity - reqRow._count.fulfillments - reservedCount);
    const previstas = reqRow.demandAllocations.filter((al) => al.status === 'PREVISTA');
    for (let idx = 0; idx < needed; idx += 1) {
      slots.push({ requestId: reqRow.id, previstaId: previstas[idx]?.id ?? null });
    }
  }
  return slots;
}

async function reassignInventoriesFifo(
  tx: Prisma.TransactionClient,
  productId: string,
  inventoryIds: readonly string[],
  actorId: string,
): Promise<number> {
  const pendingRequests = await tx.equipmentRequest.findMany({
    where: { destination: 'SUPORTE_CENTRAL', status: 'PENDENTE', isKit: false, productId, deletedAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      quantity: true,
      _count: { select: { fulfillments: true } },
      demandAllocations: {
        where: { status: { in: ['PREVISTA', 'RESERVADA'] } },
        select: { id: true, status: true },
      },
    },
  });

  const plannedQueue = buildQueueSlots(pendingRequests);
  let assignedCount = 0;
  for (const invId of inventoryIds) {
    const slot = plannedQueue[assignedCount];
    if (!slot) break;
    if (slot.previstaId) {
      await tx.demandAllocation.update({
        where: { id: slot.previstaId },
        data: { status: 'RESERVADA', inventoryId: invId, updatedBy: actorId },
      });
    } else {
      await tx.demandAllocation.create({
        data: { equipmentRequestId: slot.requestId, inventoryId: invId, status: 'RESERVADA', createdBy: actorId, updatedBy: actorId },
      });
    }
    assignedCount += 1;
  }
  return assignedCount;
}

/** Cancela alocações do pedido e realoca em FIFO unidades já reservadas no estoque central. */
export async function releaseDemandAllocationsForRequest(
  requestId: string,
  actorId: string,
): Promise<{ readonly released: number; readonly reassigned: number }> {
  return executeSystemTransaction(async (tx) => {
    const req = await tx.equipmentRequest.findUnique({
      where: { id: requestId },
      select: { id: true, productId: true, destination: true },
    });
    if (!req || req.destination !== 'SUPORTE_CENTRAL') return { released: 0, reassigned: 0 };

    const active = await tx.demandAllocation.findMany({
      where: { equipmentRequestId: requestId, status: { in: ['PREVISTA', 'RESERVADA'] } },
      select: { id: true, status: true, inventoryId: true },
    });
    if (active.length === 0) return { released: 0, reassigned: 0 };

    await tx.demandAllocation.updateMany({
      where: { id: { in: active.map((row) => row.id) } },
      data: { status: 'CANCELADA', inventoryId: null, updatedBy: actorId },
    });

    const reservedIds = active
      .filter((row) => row.status === 'RESERVADA' && row.inventoryId !== null)
      .map((row) => row.inventoryId as string);
    if (reservedIds.length === 0) return { released: active.length, reassigned: 0 };

    const reassigned = await reassignInventoriesFifo(tx, req.productId, reservedIds, actorId);
    return { released: active.length, reassigned };
  });
}

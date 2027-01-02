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
  let slotIndex = 0;
  for (const invId of inventoryIds) {
    let assigned = false;
    while (!assigned && slotIndex < plannedQueue.length) {
      const slot = plannedQueue[slotIndex];
      slotIndex += 1;
      if (!slot) break;
      if (slot.previstaId) {
        const claimed = await tx.demandAllocation.updateMany({
          where: { id: slot.previstaId, status: 'PREVISTA', inventoryId: null },
          data: { status: 'RESERVADA', inventoryId: invId, updatedBy: actorId },
        });
        if (claimed.count === 0) continue;
      } else {
        await tx.demandAllocation.create({
          data: { equipmentRequestId: slot.requestId, inventoryId: invId, status: 'RESERVADA', createdBy: actorId, updatedBy: actorId },
        });
      }
      assigned = true;
      assignedCount += 1;
    }
  }
  return assignedCount;
}

export async function releaseDemandAllocationsForRequestInTx(
  tx: Prisma.TransactionClient,
  requestId: string,
  actorId: string,
): Promise<{ readonly released: number; readonly reassigned: number }> {
  if (typeof tx.demandAllocation?.findMany !== 'function') return { released: 0, reassigned: 0 };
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
}

/** Cancela alocações do pedido e realoca em FIFO unidades já reservadas no estoque central. */
export async function releaseDemandAllocationsForRequest(
  requestId: string,
  actorId: string,
): Promise<{ readonly released: number; readonly reassigned: number }> {
  return executeSystemTransaction((tx) => releaseDemandAllocationsForRequestInTx(tx, requestId, actorId));
}

import { ConflictError } from '@/server/errors';
import type { Prisma } from '@prisma/client';

/**
 * Impede que despacho do Suporte (com pedido ou avulso) consuma serial reservado para outro pedido.
 * Se requestId for null (despacho avulso), qualquer reserva ativa bloqueia o consumo.
 */
export async function assertInventoriesNotReservedForOtherRequest(
  tx: Prisma.TransactionClient,
  inventoryIds: readonly string[],
  requestId: string | null,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.demandAllocation?.findMany !== 'function') return;
  const allocations = await tx.demandAllocation.findMany({
    where: {
      inventoryId: { in: [...inventoryIds] },
      status: 'RESERVADA',
    },
    select: {
      inventoryId: true,
      equipmentRequestId: true,
      equipmentRequest: { select: { requestCode: true } },
    },
  });
  const conflict = allocations.find((row) => row.equipmentRequestId !== requestId);
  if (conflict) {
    throw new ConflictError(`Um serial selecionado está reservado para outro pedido (${conflict.equipmentRequest.requestCode}).`);
  }
}

/** Transiciona alocações reservadas (ou previstas do pedido) para DESPACHADA ao expedir. */
export async function markDemandAllocationsDispatched(
  tx: Prisma.TransactionClient,
  requestId: string,
  inventoryIds: readonly string[],
  actorId: string,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.demandAllocation?.updateMany !== 'function') return;
  await tx.demandAllocation.updateMany({
    where: {
      inventoryId: { in: [...inventoryIds] },
      equipmentRequestId: requestId,
      status: 'RESERVADA',
    },
    data: { status: 'DESPACHADA', updatedBy: actorId },
  });
}

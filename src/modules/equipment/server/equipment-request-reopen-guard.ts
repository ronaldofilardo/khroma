import type { Prisma } from '@prisma/client';
import {
  hasPendingKitEscalation,
  type EscalatedKitStatusRow,
} from '../domain/kit-reopen-serials-rules';
import { lockEquipmentRequest } from './equipment-request-lock';

/** Reabre o pedido original somente quando não restam escalonamentos pendentes ou em trânsito. */
export async function reopenOriginIfNoPendingSiblings(
  tx: Prisma.TransactionClient,
  originRequestId: string | null,
  requestCode: string,
  reasonLabel: 'recusada' | 'cancelada',
  actorId: string,
): Promise<{ readonly reopened: boolean }> {
  if (!originRequestId || typeof tx.equipmentRequest?.findUnique !== 'function') {
    return { reopened: false };
  }
  await lockEquipmentRequest(tx, originRequestId);
  const origin = await tx.equipmentRequest.findUnique({
    where: { id: originRequestId },
    select: {
      id: true,
      status: true,
      escalatedRequests: {
        where: { deletedAt: null },
        select: {
          status: true,
          fulfillments: { select: { inventory: { select: { status: true } } } },
        },
      },
    },
  });
  if (!origin || origin.status !== 'ENCAMINHADO_SUPORTE') return { reopened: false };
  const siblings: readonly EscalatedKitStatusRow[] = origin.escalatedRequests ?? [];
  if (hasPendingKitEscalation(siblings)) return { reopened: false };

  const updated = await tx.equipmentRequest.updateMany({
    where: { id: originRequestId, status: 'ENCAMINHADO_SUPORTE' },
    data: {
      status: 'PENDENTE',
      resolvedAt: null,
      responseNotes: `Solicitação ${requestCode} ao Suporte Central ${reasonLabel} — reaberto para decisão do Gestor.`,
      updatedBy: actorId,
    },
  });
  return { reopened: updated.count === 1 };
}

/** Libera seriais reservados no estoque do Gestor quando um pedido é cancelado ou recusado. */
export async function releaseGestorReservedInventories(
  tx: Prisma.TransactionClient,
  requestId: string,
  actorId: string,
): Promise<void> {
  if (typeof tx.equipmentInventory?.updateMany !== 'function') return;
  await tx.equipmentInventory.updateMany({
    where: { reservedForRequestId: requestId },
    data: { reservedForRequestId: null, updatedBy: actorId },
  });
}

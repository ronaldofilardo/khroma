import type { Prisma } from '@prisma/client';
import {
  reopenEscalatedOriginsOnReceipt,
  type ReopenedRequestSummary,
} from './equipment-receipt-reopen-service';

type ReceiptRecord = {
  readonly id: string;
  readonly serialNumber: string;
  readonly distributorOrgId: string | null;
};

/** Reserva seriais recebidos no Gestor para o pedido original e reabre quando elegível. */
export async function handleGestorReceiptReopenAndReserve(
  tx: Prisma.TransactionClient,
  validRecords: readonly ReceiptRecord[],
  originByInventory: ReadonlyMap<string, { readonly requestId: string | null }>,
  actorId: string,
): Promise<readonly ReopenedRequestSummary[]> {
  const serialsByRequest = new Map<string, string[]>();
  const inventoryIdsByRequest = new Map<string, string[]>();
  for (const record of validRecords) {
    const reqId = originByInventory.get(record.id)?.requestId;
    if (!reqId) continue;
    const serialList = serialsByRequest.get(reqId) ?? [];
    serialList.push(record.serialNumber);
    serialsByRequest.set(reqId, serialList);
    const idList = inventoryIdsByRequest.get(reqId) ?? [];
    idList.push(record.id);
    inventoryIdsByRequest.set(reqId, idList);
  }
  if (serialsByRequest.size === 0) return [];
  return reopenEscalatedOriginsOnReceipt(tx, serialsByRequest, actorId, inventoryIdsByRequest);
}

/** Grava reservedForRequestId para impedir que outros despachos do Gestor consumam o serial. */
export async function reserveInventoriesForOriginRequest(
  tx: Prisma.TransactionClient,
  originRequestId: string,
  inventoryIds: readonly string[],
  actorId: string,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.equipmentInventory?.updateMany !== 'function') return;
  await tx.equipmentInventory.updateMany({
    where: { id: { in: [...inventoryIds] }, status: 'ESTOQUE_GESTOR' },
    data: { reservedForRequestId: originRequestId, updatedBy: actorId },
  });
}

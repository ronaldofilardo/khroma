import type { Prisma } from '@prisma/client';
import type { EquipmentStatus } from '../domain/equipment-status';

type LedgerTx = Pick<
  Prisma.TransactionClient,
  'equipmentMovement' | 'equipmentRequestFulfillment'
>;

export type MovementEntry = {
  readonly inventoryId: string;
  readonly fromStatus: EquipmentStatus | null;
  readonly toStatus: EquipmentStatus;
  readonly fromOrgId?: string | null;
  readonly toOrgId?: string | null;
  readonly requestId?: string | null;
  readonly dispatchDocumentId?: string | null;
  readonly actorId?: string | null;
  readonly reason?: string | null;
};

export async function recordEquipmentMovements(
  tx: LedgerTx,
  entries: readonly MovementEntry[],
) {
  if (entries.length === 0) return;

  await tx.equipmentMovement.createMany({
    data: entries.map((entry) => ({
      inventoryId: entry.inventoryId,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      fromOrgId: entry.fromOrgId ?? null,
      toOrgId: entry.toOrgId ?? null,
      requestId: entry.requestId ?? null,
      dispatchDocumentId: entry.dispatchDocumentId ?? null,
      actorId: entry.actorId ?? null,
      reason: entry.reason ? entry.reason.slice(0, 240) : null,
    })),
  });
}

export async function recordRequestFulfillments(
  tx: LedgerTx,
  requestId: string,
  inventoryIds: readonly string[],
  dispatchedBy?: string | null,
) {
  if (inventoryIds.length === 0) return;

  await tx.equipmentRequestFulfillment.createMany({
    data: inventoryIds.map((inventoryId) => ({
      requestId,
      inventoryId,
      dispatchedBy: dispatchedBy ?? null,
    })),
  });
}

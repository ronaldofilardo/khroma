import type { TenantTransaction } from '@/server/tenant-transaction';

/** Retorna resposta idempotente se o check-in offline (`clientEventId`) já foi processado. */
export async function findIdempotentCheckinResult(
  tx: TenantTransaction,
  organizationId: string,
  clientEventId?: string,
) {
  if (!clientEventId || typeof tx.locationCheckin?.findFirst !== 'function') return null;
  const existing = await tx.locationCheckin.findFirst({
    where: { organizationId, clientEventId },
    select: { id: true, outcome: true, distanceMeters: true },
  });
  if (!existing) return null;
  return {
    checkinId: existing.id,
    outcome: existing.outcome,
    distanceMeters: existing.distanceMeters,
    closerLocationWarning: null,
    gpsAnchorPending: false,
    gpsAnchorWarning: null,
    updatedItemIds: [] as string[],
  };
}

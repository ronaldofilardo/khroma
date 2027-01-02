import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';

type ClosingDisputeSnapshot = {
  readonly includedConfirmedDisputeIds: readonly string[];
  readonly openDisputeIds: readonly string[];
};

export async function snapshotClosingDisputesForEmission(
  tx: TenantTransaction,
  reportId: string,
): Promise<ClosingDisputeSnapshot> {
  if (typeof tx.closingReportDispute?.findMany !== 'function') {
    return { includedConfirmedDisputeIds: [], openDisputeIds: [] };
  }
  const rows = await tx.closingReportDispute.findMany({
    where: {
      reportId,
      OR: [
        { status: 'ABERTA' },
        { status: 'CONFIRMADA', chargedAt: null },
      ],
    },
    select: { id: true, status: true },
  });
  const list = Array.isArray(rows) ? rows : [];
  return {
    includedConfirmedDisputeIds: list.filter((row) => row.status === 'CONFIRMADA').map((row) => row.id),
    openDisputeIds: list.filter((row) => row.status === 'ABERTA').map((row) => row.id),
  };
}

export async function assertOpenDisputesUnchanged(
  tx: TenantTransaction,
  reportId: string,
  expectedOpenDisputeIds?: readonly string[],
): Promise<void> {
  if (!expectedOpenDisputeIds || typeof tx.closingReportDispute?.findMany !== 'function') return;
  const currentOpen = await tx.closingReportDispute.findMany({
    where: { reportId, status: 'ABERTA' },
    select: { id: true },
  });
  const currentIds = (Array.isArray(currentOpen) ? currentOpen : []).map((row) => row.id).sort();
  const expectedIds = [...expectedOpenDisputeIds].sort();
  if (currentIds.length !== expectedIds.length || currentIds.some((id, idx) => id !== expectedIds[idx])) {
    throw new ConflictError('Contestações alteradas durante a emissão. Tente novamente.');
  }
}

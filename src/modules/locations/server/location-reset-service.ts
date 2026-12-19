import { recordAudit } from '@/server/audit';
import type { TenantTransaction } from '@/server/tenant-transaction';

export async function clearItemLocationOnSwap(
  tx: TenantTransaction,
  params: {
    readonly contractItemId: string;
    readonly organizationId: string;
    readonly actorUserId: string;
    readonly reason: string;
  },
): Promise<void> {
  await tx.contractItem.update({
    where: { id: params.contractItemId },
    data: {
      installationPointId: null,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      addressSnapshot: null,
      lastLocationValidatedAt: null,
      lastLocationValidatedBy: null,
      locationProofMethod: null,
      locationBypassReason: null,
    },
  });

  await recordAudit(tx, params.actorUserId, params.organizationId, {
    action: 'CLEAR_ITEM_LOCATION_ON_SWAP',
    entityType: 'ContractItem',
    entityId: params.contractItemId,
    after: { reason: params.reason },
  });
}

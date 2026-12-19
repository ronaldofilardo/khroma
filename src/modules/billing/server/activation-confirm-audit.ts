import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';

export async function countChargePendingLocationItems(
  tx: TenantTransaction,
  chargeId: string,
  consumerAccountId: string,
): Promise<number> {
  if (typeof tx.contractItem?.count !== 'function') return 0;
  const billedIds = await resolveBilledContractItemIds(tx, chargeId);
  if (billedIds.length === 0) return 0;
  const count = await tx.contractItem.count({
    where: {
      id: { in: billedIds },
      consumerAccountId,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_LOCALIZACAO',
      deletedAt: null,
    },
  });
  return typeof count === 'number' ? count : 0;
}

export async function recordConfirmActivationAudit(
  tx: TenantTransaction,
  params: {
    readonly actorUserId: string;
    readonly organizationId: string;
    readonly chargeId: string;
    readonly previousStatus: string;
    readonly reason: string;
    readonly locationBypassReason?: string | null;
    readonly releasedBlocks: number;
    readonly activatedIds: readonly string[];
    readonly pendingLocationIds: readonly string[];
  },
): Promise<void> {
  await recordAudit(tx, params.actorUserId, params.organizationId, {
    action: 'CONFIRM_ACTIVATION_PAYMENT_MANUAL',
    entityType: 'Charge',
    entityId: params.chargeId,
    before: { status: params.previousStatus },
    after: {
      status: 'PAGA',
      confirmedBy: 'SUPORTE_MANUAL',
      reason: params.reason,
      locationBypassReason: params.locationBypassReason ?? null,
      releasedBlocks: params.releasedBlocks,
      itemsActivated: params.activatedIds,
      itemsPendingLocation: params.pendingLocationIds,
    },
  });
}

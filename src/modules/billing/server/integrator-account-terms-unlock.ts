import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { CRM_APP_SERVICE_CODE, CRM_BASE_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { hasAccountCommercialCommitment } from './commercial-terms-commitment';

function hasTermsDelegates(tx: TenantTransaction): boolean {
  const candidate = tx as { integratorAccountMarginDefault?: { deleteMany?: unknown } };
  return typeof candidate.integratorAccountMarginDefault?.deleteMany === 'function';
}

/** Destrava vencimento e margem caso todos os ativos não-CRM tenham sido removidos sem compromissos. */
export async function unlockCommercialTermsIfAccountEmpty(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
): Promise<void> {
  if (!hasTermsDelegates(tx)) return;

  const [remainingNonCrm, activeCharges, hasCommitment] = await Promise.all([
    tx.contractItem.count({
      where: {
        consumerAccountId,
        deletedAt: null,
        OR: [
          { productId: null },
          { product: { code: { notIn: [CRM_APP_SERVICE_CODE, CRM_BASE_SERVICE_CODE] } } },
        ],
      },
    }),
    tx.charge
      ? tx.charge.count({
          where: { consumerAccountId, deletedAt: null, status: { not: 'CANCELADA' } },
        })
      : Promise.resolve(0),
    hasAccountCommercialCommitment(tx, consumerAccountId),
  ]);

  if (remainingNonCrm > 0 || activeCharges > 0 || hasCommitment) return;

  await tx.integratorAccountMarginDefault.deleteMany({
    where: { consumerAccountId, organizationId: session.organizationId },
  });
  if (tx.consumerAccount?.update) {
    await tx.consumerAccount.update({
      where: { id: consumerAccountId },
      data: { contractTermMonths: 24, dueDayLockedAt: null, updatedBy: session.userId },
    });
  }
  if (tx.integratorMarginConfig) {
    await tx.integratorMarginConfig.updateMany({
      where: { organizationId: session.organizationId, consumerAccountId, status: 'ATIVO', deletedAt: null },
      data: { status: 'ARQUIVADO', updatedBy: session.userId },
    });
  }
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'UNLOCK_ACCOUNT_COMMERCIAL_TERMS',
    entityType: 'ConsumerAccount',
    entityId: consumerAccountId,
    after: { unlocked: true },
  });
}

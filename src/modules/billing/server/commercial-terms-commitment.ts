import { Decimal } from '@prisma/client/runtime/library';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { hasAccountCommercialCommitment } from './commercial-terms-commitment-check';

export { hasAccountCommercialCommitment } from './commercial-terms-commitment-check';
export type CommitmentReason = 'EQUIPMENT_REQUEST' | 'ACTIVATION';

async function recordTermsAudit(
  tx: TenantTransaction,
  session: Session,
  action: string,
  consumerAccountId: string,
  after: Record<string, unknown>,
): Promise<void> {
  if (typeof tx.auditLog?.create !== 'function') return;
  await recordAudit(tx, session.userId, session.organizationId, {
    action, entityType: 'ConsumerAccount', entityId: consumerAccountId, after,
  });
}

/** Trava vencimento e termos de margem no ponto de compromisso (1ª solicitação ou ativação). */
export async function lockAccountCommercialTermsOnCommitment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  reason: CommitmentReason,
): Promise<void> {
  const now = new Date();
  if (typeof tx.consumerAccount?.updateMany === 'function') {
    await tx.consumerAccount.updateMany({
      where: { id: consumerAccountId, dueDayLockedAt: null },
      data: { dueDayLockedAt: now, updatedBy: session.userId },
    });
  }
  if (session.scope !== 'INTEGRADOR' || typeof tx.integratorAccountMarginDefault?.findUnique !== 'function') return;

  const existing = await tx.integratorAccountMarginDefault.findUnique({
    where: { consumerAccountId },
    select: { id: true, lockedAt: true },
  });
  if (existing && existing.lockedAt !== null) return;

  if (existing) {
    await tx.integratorAccountMarginDefault.update({
      where: { id: existing.id },
      data: { lockedAt: now, updatedBy: session.userId },
    });
  } else {
    await tx.integratorAccountMarginDefault.create({
      data: {
        organizationId: session.organizationId, consumerAccountId,
        marginPercent: new Decimal('0.00'), includeProductsInMargin: true,
        lockedAt: now, createdBy: session.userId, updatedBy: session.userId,
      },
    });
  }
  await recordTermsAudit(tx, session, 'LOCK_ACCOUNT_COMMERCIAL_TERMS', consumerAccountId, {
    reason, lockedAt: now.toISOString(),
  });
}

/** Destrava vencimento e margem mantendo valores salvos quando não resta nenhum compromisso na conta. */
export async function unlockCommercialTermsIfNoCommitment(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
): Promise<boolean> {
  if (await hasAccountCommercialCommitment(tx, consumerAccountId)) return false;

  if (typeof tx.consumerAccount?.updateMany === 'function') {
    await tx.consumerAccount.updateMany({
      where: { id: consumerAccountId, dueDayLockedAt: { not: null } },
      data: { dueDayLockedAt: null, updatedBy: session.userId },
    });
  }
  if (typeof tx.integratorAccountMarginDefault?.updateMany === 'function') {
    await tx.integratorAccountMarginDefault.updateMany({
      where: { consumerAccountId, organizationId: session.organizationId, lockedAt: { not: null } },
      data: { lockedAt: null, updatedBy: session.userId },
    });
  }
  await recordTermsAudit(tx, session, 'UNLOCK_ACCOUNT_COMMERCIAL_TERMS', consumerAccountId, {
    unlocked: true, reason: 'NO_COMMITMENT',
  });
  return true;
}

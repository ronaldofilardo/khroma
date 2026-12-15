import { Decimal } from '@prisma/client/runtime/library';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { lockConsumerAccount } from '@/modules/contracts/server/consumer-crm-service';

export { unlockCommercialTermsIfAccountEmpty } from './integrator-account-terms-unlock';

type AccountCommercialTerms = {
  readonly marginPercent: number;
  readonly includeProducts: boolean;
  readonly wasAlreadyLocked: boolean;
};

type LockOrReadInput = {
  readonly consumerAccountId: string;
  readonly requestedMarginPercent?: number;
  readonly requestedIncludeProducts: boolean;
};

function hasTermsDelegates(tx: TenantTransaction): boolean {
  const candidate = tx as { integratorAccountMarginDefault?: { findUnique?: unknown } };
  return typeof candidate.integratorAccountMarginDefault?.findUnique === 'function';
}

/**
 * Na 1ª inserção trava `dueDay` e termos de margem na conta; nas demais inserções
 * ignora os valores do cliente e retorna exatamente os termos já travados.
 */
export async function lockOrReadCommercialTerms(
  tx: TenantTransaction,
  session: Session,
  input: LockOrReadInput,
): Promise<AccountCommercialTerms> {
  if (!hasTermsDelegates(tx)) {
    return {
      marginPercent: input.requestedMarginPercent ?? 0,
      includeProducts: input.requestedIncludeProducts,
      wasAlreadyLocked: false,
    };
  }

  await lockConsumerAccount(tx, input.consumerAccountId);
  const existing = await tx.integratorAccountMarginDefault.findUnique({
    where: { consumerAccountId: input.consumerAccountId },
    select: { marginPercent: true, includeProductsInMargin: true },
  });

  if (existing !== null) {
    return {
      marginPercent: Number(existing.marginPercent.toString()),
      includeProducts: existing.includeProductsInMargin,
      wasAlreadyLocked: true,
    };
  }

  const now = new Date();
  const marginPercent = input.requestedMarginPercent ?? 0;

  const created = await tx.integratorAccountMarginDefault.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId: input.consumerAccountId,
      marginPercent: new Decimal(marginPercent.toFixed(2)),
      includeProductsInMargin: input.requestedIncludeProducts,
      lockedAt: now,
      createdBy: session.userId,
      updatedBy: session.userId,
    },
  });

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'LOCK_ACCOUNT_COMMERCIAL_TERMS',
    entityType: 'IntegratorAccountMarginDefault',
    entityId: created.id,
    after: {
      consumerAccountId: input.consumerAccountId,
      marginPercent: marginPercent.toFixed(2),
      includeProductsInMargin: input.requestedIncludeProducts,
    },
  });

  return { marginPercent, includeProducts: input.requestedIncludeProducts, wasAlreadyLocked: false };
}

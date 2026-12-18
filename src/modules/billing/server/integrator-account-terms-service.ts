import { Decimal } from '@prisma/client/runtime/library';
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
 * Persiste termos de margem em rascunho (`lockedAt: null`) enquanto a conta não possui
 * compromisso (solicitação de equipamento ou ativação). Se já estiver travada (`lockedAt !== null`),
 * ignora os valores do cliente e devolve os termos travados.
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
    select: { id: true, marginPercent: true, includeProductsInMargin: true, lockedAt: true },
  });

  if (existing !== null && existing.lockedAt !== null) {
    return {
      marginPercent: Number(existing.marginPercent.toString()),
      includeProducts: existing.includeProductsInMargin,
      wasAlreadyLocked: true,
    };
  }

  if (existing !== null) {
    if (input.requestedMarginPercent === undefined) {
      return {
        marginPercent: Number(existing.marginPercent.toString()),
        includeProducts: existing.includeProductsInMargin,
        wasAlreadyLocked: false,
      };
    }
    await tx.integratorAccountMarginDefault.update({
      where: { id: existing.id },
      data: {
        marginPercent: new Decimal(input.requestedMarginPercent.toFixed(2)),
        includeProductsInMargin: input.requestedIncludeProducts,
        updatedBy: session.userId,
      },
    });
    return {
      marginPercent: input.requestedMarginPercent,
      includeProducts: input.requestedIncludeProducts,
      wasAlreadyLocked: false,
    };
  }

  const marginPercent = input.requestedMarginPercent ?? 0;
  await tx.integratorAccountMarginDefault.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId: input.consumerAccountId,
      marginPercent: new Decimal(marginPercent.toFixed(2)),
      includeProductsInMargin: input.requestedIncludeProducts,
      lockedAt: null,
      createdBy: session.userId,
      updatedBy: session.userId,
    },
  });

  return { marginPercent, includeProducts: input.requestedIncludeProducts, wasAlreadyLocked: false };
}

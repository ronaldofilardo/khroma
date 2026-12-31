import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { resolveActivationChargePlan } from '@/modules/billing/domain/activation-toggle-rules';
import { lockAccountCommercialTermsOnCommitment } from './commercial-terms-commitment';
import { emitConsumerCharge } from './consumer-charge-emission-service';
import {
  collectBilledSets,
  findOpenServiceDraft,
  type ActiveChargeSummary,
} from './activation-draft-sync';
import { loadServiceOnlyAccount, pickUnbilledAccount, recomposeDraftActivationCharge } from './activation-charge-recompose';
import { notifyFirstLicenseBoletoRequested } from './billing-activation-notifications';

/**
 * Garante a cobrança de ativação na mesma transação (`tx`) do toggle/lote:
 * - apenas hardware (sem serviços): retorna null (não bloqueia);
 * - sem cobrança ativa: cria 1ª cobrança (`SERVICO`);
 * - cobrança aberta com `boletoSentAt === null`: recompõe linhas e total;
 * - cobrança anterior já enviada/paga: gera cobrança complementar p/ novos serviços.
 */
function hasActivationTxDelegates(tx: TenantTransaction): boolean {
  return typeof tx.charge?.findMany === 'function' && typeof tx.consumerAccount?.findFirst === 'function';
}

export async function ensureActivationChargeInTx(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date,
): Promise<string | null> {
  if (!hasActivationTxDelegates(tx)) return null;
  const serviceAccount = await loadServiceOnlyAccount(tx, session.organizationId, consumerAccountId, now);
  if (!serviceAccount) return null;

  const foundCharges = await tx.charge.findMany({
    where: { consumerAccountId, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null, status: { notIn: ['CANCELADA', 'ESTORNADA'] } },
    select: { id: true, status: true, boletoSentAt: true, split: true },
    orderBy: { createdAt: 'desc' },
  });
  const activeCharges = Array.isArray(foundCharges) ? (foundCharges as ActiveChargeSummary[]) : [];

  const openDraft = findOpenServiceDraft(activeCharges);
  const { billedSet, billedByOtherCharges } = await collectBilledSets(
    tx,
    activeCharges,
    serviceAccount,
    openDraft?.id,
  );
  const unbilledAccount = pickUnbilledAccount(serviceAccount, billedSet);
  const plan = resolveActivationChargePlan({
    hasServiceItems: true,
    openDraftChargeId: openDraft?.id ?? null,
    hasAnyActiveCharge: activeCharges.length > 0,
    hasUnbilledServices: unbilledAccount !== null,
  });

  if (plan === 'NO_OP') return null;
  if (plan === 'RECOMPOSE_DRAFT' && openDraft) {
    const draftAccount = pickUnbilledAccount(serviceAccount, billedByOtherCharges);
    return draftAccount
      ? recomposeDraftActivationCharge(tx, { session, chargeId: openDraft.id, serviceAccount: draftAccount, now })
      : null;
  }
  return emitActivationChargeInTx(tx, session, unbilledAccount ?? serviceAccount, now);
}

async function emitActivationChargeInTx(
  tx: TenantTransaction,
  session: Session,
  account: Awaited<ReturnType<typeof loadServiceOnlyAccount>> & object,
  now: Date,
): Promise<string> {
  await lockAccountCommercialTermsOnCommitment(tx, session, account.id, 'ACTIVATION');
  const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const created = await emitConsumerCharge(tx, { session, account, period, sequence: 1, firstPaymentAt: null, now, source: 'SOLICITACAO_ATIVACAO', split: 'SERVICO' });
  await notifyFirstLicenseBoletoRequested(tx, { chargeId: created.id, consumerAccountId: account.id, actorId: session.userId, organizationId: session.organizationId });
  return created.id;
}

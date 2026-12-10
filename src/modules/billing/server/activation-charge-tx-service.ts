import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { resolveActivationChargePlan } from '@/modules/billing/domain/activation-toggle-rules';
import { emitConsumerCharge } from './consumer-charge-emission-service';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';
import {
  loadServiceOnlyAccount,
  pickUnbilledAccount,
  recomposeDraftActivationCharge,
} from './activation-charge-recompose';

/**
 * Garante a cobrança de ativação na mesma transação (`tx`) do toggle/lote:
 * - apenas hardware (sem serviços): retorna null (não bloqueia);
 * - sem cobrança ativa: cria 1ª cobrança (`SERVICO`);
 * - cobrança aberta com `boletoSentAt === null`: recompõe linhas e total;
 * - cobrança anterior já enviada/paga: gera cobrança complementar p/ novos serviços.
 */
export async function ensureActivationChargeInTx(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date,
): Promise<string | null> {
  if (typeof tx.charge?.findMany !== 'function' || typeof tx.consumerAccount?.findFirst !== 'function') {
    return null;
  }
  const serviceAccount = await loadServiceOnlyAccount(tx, session.organizationId, consumerAccountId, now);
  if (!serviceAccount) return null;

  const activeCharges = await tx.charge.findMany({
    where: { consumerAccountId, deletedAt: null, status: { notIn: ['CANCELADA', 'ESTORNADA'] } },
    select: { id: true, status: true, boletoSentAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const openDraft = activeCharges.find((charge) => charge.status === 'EMITIDA' && charge.boletoSentAt === null);
  const billedSet = new Set<string>();
  for (const charge of activeCharges) {
    const ids = await resolveBilledContractItemIds(tx, charge.id);
    for (const id of ids) billedSet.add(id);
  }
  const unbilledAccount = pickUnbilledAccount(serviceAccount, billedSet);
  const plan = resolveActivationChargePlan({
    hasServiceItems: true,
    openDraftChargeId: openDraft?.id ?? null,
    hasAnyActiveCharge: activeCharges.length > 0,
    hasUnbilledServices: unbilledAccount !== null,
  });

  if (plan === 'NO_OP') return null;
  if (plan === 'RECOMPOSE_DRAFT' && openDraft) {
    return recomposeDraftActivationCharge(tx, { session, chargeId: openDraft.id, serviceAccount, now });
  }
  const targetAccount = plan === 'CREATE_COMPLEMENTARY' && unbilledAccount ? unbilledAccount : serviceAccount;
  const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const created = await emitConsumerCharge(tx, {
    session,
    account: targetAccount,
    period,
    sequence: 1,
    firstPaymentAt: null,
    now,
    source: 'SOLICITACAO_ATIVACAO',
    split: 'SERVICO',
  });
  return created.id;
}

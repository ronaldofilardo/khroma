import { randomUUID } from 'node:crypto';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { resolveChargeChannel, type FaturableAccount } from '@/modules/billing/server/faturable';
import { getOperationalFee, getPeriodDueDate, planConsumerCharge } from '@/modules/billing/domain/billing-rules';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import { buildChargeLines, toPrismaChargeItemCreates } from './charge-lines-builder';
import { syncActivationComodatoForChargeInTx } from './activation-comodato-emitter';
import { lockAndAssertNoActiveCharge } from './charge-emission-guard';
import type { ChargeSplitKind } from '@/modules/billing/domain/charge-split';

type EmitChargeSource = 'PAINEL_FINANCEIRO' | 'SOLICITACAO_ATIVACAO';

type EmitConsumerChargeInput = {
  readonly session: Session;
  readonly account: FaturableAccount;
  readonly period: string;
  readonly sequence: number;
  readonly firstPaymentAt: Date | null;
  readonly now: Date;
  readonly source: EmitChargeSource;
  readonly split?: ChargeSplitKind;
  readonly precomputedAsaasChargeId?: string | null;
};

function resolveInlineAsaasChargeId(channel: string, precomputed: string | null | undefined): string | null {
  if (channel !== 'ASAAS') return null;
  if (precomputed) return precomputed;
  return canSimulateAsaasBoleto() ? `asaas_sim_${randomUUID()}` : null;
}

/** Emite a cobrança do consumidor com a regra dos 3 ciclos (D-33), sem HTTP dentro de tx. */
export async function emitConsumerCharge(tx: TenantTransaction, input: EmitConsumerChargeInput) {
  const split = input.split ?? 'UNICO';
  await lockAndAssertNoActiveCharge(tx, {
    organizationId: input.session.organizationId,
    consumerAccountId: input.account.id,
    period: input.period,
    split,
    source: input.source,
  });
  const plan = planConsumerCharge({
    sequence: input.sequence,
    monthlyTotal: input.account.monthlyTotal,
    firstPaymentAt: input.firstPaymentAt,
    requestedDueDate: getPeriodDueDate(input.period, input.account.dueDay),
    today: input.now,
  });
  if (!plan.ok) {
    throw new ValidationError(plan.reason, { period: [plan.reason] });
  }

  const organization = await tx.organization.findUnique({
    where: { id: input.session.organizationId },
    select: { paymentFlow: true, managerId: true },
  });
  const channel = resolveChargeChannel(organization?.paymentFlow ?? null);
  const fee = getOperationalFee(channel);
  const { lines, total } = buildChargeLines({
    organizationId: input.session.organizationId,
    items: input.account.items,
    prices: input.account.prices,
    factor: plan.factor,
    fee,
  });

  const charge = await tx.charge.create({
    data: {
      organizationId: input.session.organizationId,
      managerId: organization?.managerId ?? null,
      consumerAccountId: input.account.id,
      period: input.period,
      dueDate: plan.dueDate,
      totalAmount: total,
      channel,
      split,
      status: 'EMITIDA',
      asaasChargeId: resolveInlineAsaasChargeId(channel, input.precomputedAsaasChargeId),
      items: { create: toPrismaChargeItemCreates(lines) },
    },
    include: { items: true },
  });

  const comodatoSync =
    input.source === 'SOLICITACAO_ATIVACAO'
      ? await syncActivationComodatoForChargeInTx(tx, {
          session: input.session, chargeId: charge.id, consumerAccountId: input.account.id,
          serviceContractItemIds: input.account.items.map((asset) => asset.id), now: input.now,
        })
      : { changed: false, totalAmount: null };
  const finalTotal = comodatoSync.changed && comodatoSync.totalAmount !== null ? comodatoSync.totalAmount : total;

  await recordAudit(tx, input.session.userId, input.session.organizationId, {
    action: 'GENERATE_CONSUMER_CHARGE', entityType: 'Charge', entityId: charge.id,
    after: {
      consumerAccountId: input.account.id, period: input.period, channel, split,
      sequence: input.sequence, factor: plan.factor, total: finalTotal, dueDate: plan.dueDate,
      source: input.source, marginAppliedProductIds: input.account.marginAppliedProductIds ?? [],
    },
  });

  return comodatoSync.changed && comodatoSync.totalAmount !== null
    ? { ...charge, totalAmount: finalTotal as unknown as typeof charge.totalAmount }
    : charge;
}

import { randomUUID } from 'node:crypto';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import {
  loadFaturableAccount,
  type FaturableAccount,
} from '@/modules/billing/server/faturable';
import {
  getPeriodDueDate,
  planConsumerCharge,
  type ChargeChannelKind,
} from '@/modules/billing/domain/billing-rules';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import { buildChargeLines, toPrismaChargeItemCreates } from './charge-lines-builder';

type BatchChargeOutcome =
  | {
      readonly ok: true;
      readonly charge: { id: string; accountName: string; totalAmount: number };
    }
  | { readonly ok: false; readonly reason: string };

/** Gera a cobrança de uma conta ou devolve o motivo do pulo. */
export async function generateChargeForAccount(
  tx: TenantTransaction,
  session: Session,
  account: { readonly id: string; readonly name: string; readonly dueDay: number },
  period: string,
  managerId: string | null,
  channel: ChargeChannelKind,
  fee: number,
  now: Date,
): Promise<BatchChargeOutcome> {
  const existingCharge = await tx.charge.findFirst({
    where: {
      consumerAccountId: account.id,
      period,
      channel: { not: 'INTEGRADOR_ASAAS' },
      status: { notIn: ['CANCELADA', 'ESTORNADA'] },
      deletedAt: null,
    },
  });
  if (existingCharge !== null) {
    return { ok: false, reason: 'Já possui cobrança ativa neste período' };
  }

  let faturable: FaturableAccount;
  try {
    faturable = await loadFaturableAccount(tx, session.organizationId, account.id, now, {
      excludePendingActivation: true,
    });
  } catch (error: unknown) {
    return { ok: false, reason: error instanceof Error ? error.message : 'Sem itens faturáveis' };
  }

  const allCharges = await tx.charge.findMany({
    where: { consumerAccountId: account.id, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, period: true, paidAt: true, status: true },
  });
  const active = allCharges.filter(
    (charge) => charge.status !== 'CANCELADA' && charge.status !== 'ESTORNADA',
  );

  const plan = planConsumerCharge({
    sequence: active.length + 1,
    monthlyTotal: faturable.monthlyTotal,
    firstPaymentAt: active.length > 0 ? (active[0]?.paidAt ?? null) : null,
    requestedDueDate: getPeriodDueDate(period, faturable.dueDay),
    today: now,
  });
  if (!plan.ok) {
    return { ok: false, reason: plan.reason };
  }

  const { lines, total } = buildChargeLines({
    organizationId: session.organizationId,
    items: faturable.items,
    prices: faturable.prices,
    factor: plan.factor,
    fee,
  });

  const charge = await tx.charge.create({
    data: {
      organizationId: session.organizationId,
      managerId,
      consumerAccountId: account.id,
      period,
      dueDate: plan.dueDate,
      totalAmount: total,
      channel,
      status: 'EMITIDA',
      asaasChargeId: channel === 'ASAAS' && canSimulateAsaasBoleto() ? `asaas_sim_${randomUUID()}` : null,
      items: { create: toPrismaChargeItemCreates(lines) },
    },
  });

  return { ok: true, charge: { id: charge.id, accountName: account.name, totalAmount: total } };
}

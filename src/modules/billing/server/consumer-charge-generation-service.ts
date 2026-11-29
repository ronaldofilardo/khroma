import { randomUUID } from 'node:crypto';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { loadFaturableAccount, resolveChargeChannel } from '@/modules/billing/server/faturable';
import {
  getOperationalFee,
  getPeriodDueDate,
  planConsumerCharge,
} from '@/modules/billing/domain/billing-rules';
import { generateConsumerChargeInputSchema } from '@/modules/billing/types';
import { buildChargeLines } from './charge-lines-builder';

/** Cobrança ao consumidor com a regra dos 3 ciclos (D-33). */
export async function generateConsumerCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateConsumerChargeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cobrança.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const now = new Date();
    const account = await loadFaturableAccount(
      tx,
      session.organizationId,
      input.consumerAccountId,
      now,
    );

    const allCharges = await tx.charge.findMany({
      where: { consumerAccountId: account.id, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, period: true, paidAt: true, status: true },
    });
    // Canceladas não consomem sequência, período nem servem de base para o pró-rata.
    const active = allCharges.filter((charge) => charge.status !== 'CANCELADA');
    if (active.some((charge) => charge.period === input.period)) {
      throw new ConflictError(`Já existe cobrança para o período ${input.period} nesta conta.`);
    }

    const plan = planConsumerCharge({
      sequence: active.length + 1,
      monthlyTotal: account.monthlyTotal,
      firstPaymentAt: active.length > 0 ? (active[0]?.paidAt ?? null) : null,
      requestedDueDate: getPeriodDueDate(input.period, account.dueDay),
      today: now,
    });
    if (!plan.ok) {
      throw new ValidationError(plan.reason, { period: [plan.reason] });
    }

    const organization = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { paymentFlow: true, managerId: true },
    });
    const channel = resolveChargeChannel(organization?.paymentFlow ?? null);
    const fee = getOperationalFee(channel);

    const { lines, total } = buildChargeLines({
      organizationId: session.organizationId,
      items: account.items,
      prices: account.prices,
      factor: plan.factor,
      fee,
    });

    const charge = await tx.charge.create({
      data: {
        organizationId: session.organizationId,
        managerId: organization?.managerId ?? null,
        consumerAccountId: account.id,
        period: input.period,
        dueDate: plan.dueDate,
        totalAmount: total,
        channel,
        status: 'EMITIDA',
        asaasChargeId: channel === 'ASAAS' ? `asaas_sim_${randomUUID()}` : null,
        items: { create: lines },
      },
      include: { items: true },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'GENERATE_CONSUMER_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      after: {
        consumerAccountId: account.id,
        period: input.period,
        channel,
        sequence: active.length + 1,
        factor: plan.factor,
        total,
        dueDate: plan.dueDate,
      },
    });

    return charge;
  });
}

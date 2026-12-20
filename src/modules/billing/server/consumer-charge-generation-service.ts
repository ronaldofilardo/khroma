import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { loadFaturableAccount, resolveChargeChannel } from '@/modules/billing/server/faturable';
import { emitConsumerCharge } from '@/modules/billing/server/consumer-charge-emission-service';
import { generateConsumerChargeInputSchema } from '@/modules/billing/types';
import { getOperationalFee, getPeriodDueDate, planConsumerCharge } from '@/modules/billing/domain/billing-rules';
import { canSimulateAsaasBoleto, createAsaasBoleto } from './asaas-charge-creator';
import { ensureGlobalAsaasCustomerForConsumer } from './asaas-global-customer-resolver';
import { buildChargeLines } from './charge-lines-builder';

/** Cobrança ao consumidor com a regra dos 3 ciclos (D-33) e HTTP fora de tx (R-40). */
export async function generateConsumerCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateConsumerChargeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cobrança.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const now = new Date();

  const prep = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const account = await loadFaturableAccount(tx, session.organizationId, input.consumerAccountId, now, { excludePendingActivation: true });
    const allCharges = await tx.charge.findMany({
      where: { consumerAccountId: account.id, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, period: true, paidAt: true, status: true },
    });
    const active = allCharges.filter((charge) => charge.status !== 'CANCELADA' && charge.status !== 'ESTORNADA');
    if (active.some((charge) => charge.period === input.period)) {
      throw new ConflictError(`Já existe cobrança para o período ${input.period} nesta conta.`);
    }
    const org = await tx.organization.findUnique({ where: { id: session.organizationId }, select: { paymentFlow: true } });
    const channel = resolveChargeChannel(org?.paymentFlow ?? null);
    const sequence = active.length + 1;
    const firstPaymentAt = active.length > 0 ? (active[0]?.paidAt ?? null) : null;
    return { account, channel, sequence, firstPaymentAt };
  });

  let precomputedAsaasChargeId: string | null = null;
  if (prep.channel === 'ASAAS' && !canSimulateAsaasBoleto()) {
    const plan = planConsumerCharge({
      sequence: prep.sequence, monthlyTotal: prep.account.monthlyTotal, firstPaymentAt: prep.firstPaymentAt,
      requestedDueDate: getPeriodDueDate(input.period, prep.account.dueDay), today: now,
    });
    if (!plan.ok) throw new ValidationError(plan.reason, { period: [plan.reason] });
    const { total } = buildChargeLines({
      organizationId: session.organizationId, items: prep.account.items, prices: prep.account.prices,
      factor: plan.factor, fee: getOperationalFee('ASAAS'),
    });
    const asaasCustomerId = await ensureGlobalAsaasCustomerForConsumer(prep.account.id);
    precomputedAsaasChargeId = await createAsaasBoleto({
      amount: total, dueDate: plan.dueDate, description: `Mensalidade ${input.period}`,
      externalReference: `${prep.account.id}:${input.period}`, asaasCustomerId,
    });
  }

  return executeTenantTransaction(session, 'billing:manage', (tx) =>
    emitConsumerCharge(tx, {
      session, account: prep.account, period: input.period, sequence: prep.sequence,
      firstPaymentAt: prep.firstPaymentAt, now, source: 'PAINEL_FINANCEIRO', precomputedAsaasChargeId,
    }),
  );
}

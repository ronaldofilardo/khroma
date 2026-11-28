import { randomUUID } from 'node:crypto';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { releaseBlocks } from '@/modules/billing/server/access-state';
import {
  loadFaturableAccount,
  resolveChargeChannel,
  type FaturableAccount,
} from '@/modules/billing/server/faturable';
import {
  canCancelCharge,
  getOperationalFee,
  getPeriodDueDate,
  planConsumerCharge,
  scaleAmounts,
  sumAmounts,
  type ChargeChannelKind,
} from '@/modules/billing/domain/billing-rules';
import {
  chargeIdInputSchema,
  generateBatchConsumerChargesInputSchema,
  generateConsumerChargeInputSchema,
} from '@/modules/billing/types';

/**
 * Cobrança ao consumidor com a regra dos 3 ciclos (D-33), lote da carteira,
 * cancelamento antes do pagamento e quitação manual de canal próprio.
 */

// ---------------------------------------------------------------------------
// Cobrança ao consumidor (3 ciclos, D-33)
// ---------------------------------------------------------------------------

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

    const scaled = scaleAmounts(account.prices, plan.factor);
    const serviceLines = account.items.map((asset, index) => ({
      type: 'SERVICO' as const,
      organizationId: session.organizationId,
      contractItemId: asset.id,
      productId: asset.productId,
      description: asset.description,
      amount: scaled[index] ?? 0,
    }));
    const feeLines =
      fee > 0
        ? [
            {
              type: 'FEE' as const,
              organizationId: session.organizationId,
              contractItemId: null,
              productId: null,
              description: 'Taxa operacional por boleto (Asaas) — destinada ao SUPORTE',
              amount: fee,
            },
          ]
        : [];
    const lines = [...serviceLines, ...feeLines];
    const total = sumAmounts(lines.map((line) => line.amount));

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

type BatchChargeOutcome =
  | {
      readonly ok: true;
      readonly charge: { id: string; accountName: string; totalAmount: number };
    }
  | { readonly ok: false; readonly reason: string };

/** Gera a cobrança de uma conta ou devolve o motivo do pulo. */
async function generateChargeForAccount(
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
    where: { consumerAccountId: account.id, period, status: { not: 'CANCELADA' }, deletedAt: null },
  });
  if (existingCharge !== null) {
    return { ok: false, reason: 'Já possui cobrança ativa neste período' };
  }

  let faturable: FaturableAccount;
  try {
    faturable = await loadFaturableAccount(tx, session.organizationId, account.id, now);
  } catch (error: unknown) {
    return { ok: false, reason: error instanceof Error ? error.message : 'Sem itens faturáveis' };
  }

  const allCharges = await tx.charge.findMany({
    where: { consumerAccountId: account.id, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, period: true, paidAt: true, status: true },
  });
  const active = allCharges.filter((charge) => charge.status !== 'CANCELADA');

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

  const scaled = scaleAmounts(faturable.prices, plan.factor);
  const serviceLines = faturable.items.map((asset, index) => ({
    type: 'SERVICO' as const,
    organizationId: session.organizationId,
    contractItemId: asset.id,
    productId: asset.productId,
    description: asset.description,
    amount: scaled[index] ?? 0,
  }));
  const feeLines =
    fee > 0
      ? [
          {
            type: 'FEE' as const,
            organizationId: session.organizationId,
            contractItemId: null,
            productId: null,
            description: 'Taxa operacional por boleto (Asaas) — destinada ao SUPORTE',
            amount: fee,
          },
        ]
      : [];
  const lines = [...serviceLines, ...feeLines];
  const total = sumAmounts(lines.map((line) => line.amount));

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
      asaasChargeId: channel === 'ASAAS' ? `asaas_sim_${randomUUID()}` : null,
      items: { create: lines },
    },
  });

  return { ok: true, charge: { id: charge.id, accountName: account.name, totalAmount: total } };
}

/**
 * Geração de cobranças em lote para toda a carteira de consumidores do integrador.
 * Itera sobre todas as contas ativas com itens ligados que ainda não possuem cobrança
 * no período informado. Aplica o canal do integrador (Asaas ou Próprio) e taxas vigentes.
 */
export async function generateBatchConsumerCharges(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateBatchConsumerChargesInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Período inválido para lote.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const now = new Date();

    const organization = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { paymentFlow: true, managerId: true },
    });
    const channel = resolveChargeChannel(organization?.paymentFlow ?? null);
    const fee = getOperationalFee(channel);

    const accounts = await tx.consumerAccount.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, dueDay: true },
    });

    const generated: Array<{ id: string; accountName: string; totalAmount: number }> = [];
    const skipped: Array<{ accountName: string; reason: string }> = [];

    for (const account of accounts) {
      const outcome = await generateChargeForAccount(
        tx,
        session,
        account,
        input.period,
        organization?.managerId ?? null,
        channel,
        fee,
        now,
      );
      if (outcome.ok) {
        generated.push(outcome.charge);
      } else {
        skipped.push({ accountName: account.name, reason: outcome.reason });
      }
    }

    if (generated.length > 0) {
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'GENERATE_BATCH_CONSUMER_CHARGES',
        entityType: 'Charge',
        entityId: session.organizationId,
        after: {
          period: input.period,
          generatedCount: generated.length,
          skippedCount: skipped.length,
          totalAmount: sumAmounts(generated.map((generatedEntry) => generatedEntry.totalAmount)),
        },
      });
    }

    return {
      period: input.period,
      generatedCount: generated.length,
      skippedCount: skipped.length,
      totalAmount: sumAmounts(generated.map((generatedEntry) => generatedEntry.totalAmount)),
      generated,
      skipped,
    };
  });
}

/** Cancelamento antes do pagamento não gera taxa (Sprint E). */
export async function cancelCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cancelamento.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, status: true, period: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (!canCancelCharge(charge.status)) {
      throw new ConflictError(
        charge.status === 'PAGA'
          ? 'Cobrança já quitada: cancelamento indisponível.'
          : 'Cobrança já cancelada.',
      );
    }

    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'CANCELADA' },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CANCEL_CONSUMER_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status, period: charge.period },
      after: { status: updated.status },
    });

    return updated;
  });
}

/** Canal próprio (OWN): o integrador confirma o recebimento manualmente. */
export async function markOwnChargePaid(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para quitação.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, status: true, channel: true, consumerAccountId: true, period: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (charge.channel !== 'OWN') {
      throw new ValidationError(
        'Canal Asaas: a quitação chega automaticamente pelo webhook.',
        { chargeId: ['Canal Asaas: a quitação chega automaticamente pelo webhook.'] },
      );
    }
    if (charge.status !== 'EMITIDA' && charge.status !== 'VENCIDA') {
      throw new ConflictError('Cobrança não está em aberto.');
    }

    const now = new Date();
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'PAGA', paidAt: now },
    });
    const released = await releaseBlocks(tx, session.organizationId, {
      scope: 'CONTA',
      consumerAccountId: charge.consumerAccountId,
      reason: 'Quitação manual da cobrança de canal próprio.',
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MARK_CHARGE_PAID',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: updated.status, paidAt: now, releasedBlocks: released },
    });

    return updated;
  });
}

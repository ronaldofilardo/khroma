import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import { isAsaasPaidStatus } from '@/modules/billing/domain/asaas-status-rules';
import type { AsaasPaymentRecord } from './integrator-asaas-payment-client';
import type { AsaasEnvironment } from './integrator-asaas-http';
import { applyIntegratorAsaasRefundOrDelete } from './integrator-asaas-webhook-refund';
import { notifyIntegratorAsaasPaid } from './billing-asaas-notifications';

export type WebhookAccountContext = {
  readonly id: string;
  readonly organizationId: string;
  readonly environment: AsaasEnvironment;
};

async function applyChargePayment(
  tx: TenantTransaction,
  account: WebhookAccountContext,
  charge: { readonly id: string; readonly status: string; readonly totalAmount: unknown; readonly isSandbox: boolean },
  payment: AsaasPaymentRecord,
  now: Date,
): Promise<string> {
  if (!isAsaasPaidStatus(payment.status)) return 'VERIFICATION_FAILED';
  if (charge.status !== 'EMITIDA' && charge.status !== 'VENCIDA') return 'IGNORED';
  const expected = Number(String(charge.totalAmount));
  if (payment.value + 0.001 < expected) {
    await recordAudit(tx, null, account.organizationId, {
      action: 'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: charge.id,
      after: { mismatch: true, asaasChargeId: payment.id },
    });
    return 'AMOUNT_MISMATCH';
  }
  await tx.charge.update({
    where: { id: charge.id, organizationId: account.organizationId },
    data: { status: 'PAGA', paidAt: now, settlementSource: 'ASAAS_WEBHOOK', lastSyncedAt: now },
  });
  let feeRecorded = false;
  if (!charge.isSandbox) {
    const created = await tx.operationalFeeEntry.createMany({
      data: [{ organizationId: account.organizationId, chargeId: charge.id, kind: 'APURADA', amount: OPERATIONAL_FEE_AMOUNT, reason: 'Taxa operacional Asaas próprio do integrador.' }],
      skipDuplicates: true,
    });
    feeRecorded = created.count > 0;
  }
  await recordAudit(tx, null, account.organizationId, {
    action: 'MARK_INTEGRADOR_ASAAS_CHARGE_PAID', entityType: 'Charge', entityId: charge.id, before: { status: charge.status },
    after: { status: 'PAGA', paidAt: now, settlementSource: 'ASAAS_WEBHOOK', feeRecorded, isSandbox: charge.isSandbox },
  });
  await notifyIntegratorAsaasPaid(tx, { chargeId: charge.id, organizationId: account.organizationId });
  return 'PROCESSED';
}

export async function applyIntegratorAsaasWebhookTransition(input: {
  readonly account: WebhookAccountContext;
  readonly eventId: string;
  readonly eventType: string;
  readonly payloadHash: string;
  readonly verifiedPayment: AsaasPaymentRecord;
}): Promise<{ readonly outcome: string }> {
  const { account, eventId, eventType, payloadHash, verifiedPayment } = input;
  return executeSystemTransaction(async (tx) => {
    let event;
    try {
      event = await tx.asaasEvent.create({
        data: { eventId, type: eventType, payloadHash, organizationId: account.organizationId, environment: account.environment },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) return { outcome: 'DUPLICATE' };
      throw error;
    }
    const now = new Date();
    const isTestRef = verifiedPayment.externalReference === `khroma_test:${account.id}`;
    const isPaidEvent = eventType === 'PAYMENT_RECEIVED' || eventType === 'PAYMENT_CONFIRMED';
    let outcome = 'IGNORED';
    if (isTestRef) {
      if (isPaidEvent && isAsaasPaidStatus(verifiedPayment.status)) {
        await tx.integratorAsaasAccount.update({ where: { id: account.id }, data: { lastTestConfirmedAt: now } });
        outcome = 'TEST_CONFIRMED';
      }
    } else {
      const charge = await tx.charge.findFirst({
        where: { asaasChargeId: verifiedPayment.id, organizationId: account.organizationId, channel: 'INTEGRADOR_ASAAS' },
        select: { id: true, status: true, totalAmount: true, settlementSource: true, isSandbox: true, dueDate: true },
      });
      outcome = !charge
        ? 'NOT_FOUND'
        : isPaidEvent
          ? await applyChargePayment(tx, account, charge, verifiedPayment, now)
          : await applyIntegratorAsaasRefundOrDelete(tx, account, charge, eventType, verifiedPayment, now);
    }
    await tx.asaasEvent.update({ where: { id: event.id }, data: { processedAt: now, outcome } });
    return { outcome };
  });
}

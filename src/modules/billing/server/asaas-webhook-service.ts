import { createHash } from 'node:crypto';
import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { verifyAsaasPayment } from '@/modules/billing/server/asaas-fetch-back';
import { parseGlobalAsaasWebhookPayload } from './asaas-webhook-payload';
import { applyPayment } from './asaas-payment-application-service';
import { applyPaymentDeletion } from './asaas-refund-application-service';
import { recordAudit } from '@/server/audit';
import { notifyAsaasEventAnomaly, notifyClosingReportOverdue } from './billing-asaas-notifications';
import { claimAsaasEvent } from './asaas-event-claim';
import { lockChargeForUpdate } from './charge-lock';

type WebhookResult = { readonly outcome: string };

const TERMINAL_OUTCOMES = new Set([
  'PROCESSED',
  'IGNORED',
  'VERIFICATION_FAILED',
  'AMOUNT_MISMATCH',
  'NOT_FOUND',
]);

async function applyGlobalOverdue(tx: TenantTransaction, asaasChargeId: string): Promise<string> {
  const charge = await tx.charge.findUnique({ where: { asaasChargeId } });
  if (charge && charge.channel !== 'INTEGRADOR_ASAAS' && charge.status === 'EMITIDA') {
    await lockChargeForUpdate(tx, charge.id);
    await tx.charge.update({ where: { id: charge.id, organizationId: charge.organizationId, status: 'EMITIDA' }, data: { status: 'VENCIDA' } });
    await recordAudit(tx, null, charge.organizationId, {
      action: 'MARK_CHARGE_OVERDUE', entityType: 'Charge', entityId: charge.id,
      before: { status: 'EMITIDA' }, after: { status: 'VENCIDA' },
    });
    return 'PROCESSED';
  }
  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report && report.status === 'AGUARDANDO_PAGAMENTO') {
    await tx.closingReport.update({ where: { id: report.id, organizationId: report.organizationId, status: 'AGUARDANDO_PAGAMENTO' }, data: { status: 'VENCIDO' } });
    await recordAudit(tx, null, report.organizationId, {
      action: 'MARK_REPORT_OVERDUE', entityType: 'ClosingReport', entityId: report.id,
      before: { status: 'AGUARDANDO_PAGAMENTO' }, after: { status: 'VENCIDO' },
    });
    await notifyClosingReportOverdue(tx, { reportId: report.id, organizationId: report.organizationId });
    return 'PROCESSED';
  }
  return charge || report ? 'IGNORED' : 'NOT_FOUND';
}

async function persistWebhookError(eventId: string, eventType: string, payloadHash: string): Promise<void> {
  try {
    await executeSystemTransaction(async (tx) => {
      if (typeof tx.asaasEvent.upsert === 'function') {
        await tx.asaasEvent.upsert({
          where: { eventId },
          create: { eventId, type: eventType, payloadHash, processedAt: new Date(), outcome: 'ERROR' },
          update: { processedAt: new Date(), outcome: 'ERROR' },
        });
        await notifyAsaasEventAnomaly(tx, { eventId, outcome: 'ERROR' });
        return;
      }
      const existing = await tx.asaasEvent.findUnique({ where: { eventId }, select: { id: true } });
      if (existing) {
        await tx.asaasEvent.update({ where: { id: existing.id }, data: { processedAt: new Date(), outcome: 'ERROR' } });
      }
      await notifyAsaasEventAnomaly(tx, { eventId, outcome: 'ERROR' });
    });
  } catch {
    // Falha secundária ao gravar outcome não mascara o erro original.
  }
}

/**
 * Webhook global Asaas v3 em 3 fases (R-30 / R-40):
 * A) checagem rápida de duplicata; B) fetch-back fora da transação;
 * C) escrita atômica com erro gravado em transação separada (sem perder no rollback).
 */
export async function applyAsaasEvent(rawInput: unknown): Promise<WebhookResult> {
  const input = parseGlobalAsaasWebhookPayload(rawInput);
  const existing = await executeSystemTransaction((tx) =>
    tx.asaasEvent.findUnique({ where: { eventId: input.eventId }, select: { id: true, outcome: true } }),
  );
  if (existing?.outcome && TERMINAL_OUTCOMES.has(existing.outcome)) return { outcome: 'DUPLICATE' };

  const isPaidEvent = input.eventType === 'PAYMENT_RECEIVED' || input.eventType === 'PAYMENT_CONFIRMED';
  const verification = isPaidEvent ? await verifyAsaasPayment(input.paymentId) : null;
  const payloadHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');

  try {
    return await executeSystemTransaction(async (tx) => {
      const eventRow = await claimAsaasEvent(tx, {
        existingId: existing?.id,
        eventId: input.eventId,
        eventType: input.eventType,
        payloadHash,
      });
      if (!eventRow) return { outcome: 'DUPLICATE' };

      let outcome: string;
      if (isPaidEvent) {
        outcome = verification?.confirmed ? await applyPayment(tx, input.paymentId, verification.value) : 'VERIFICATION_FAILED';
      } else if (input.eventType === 'PAYMENT_OVERDUE') {
        outcome = await applyGlobalOverdue(tx, input.paymentId);
      } else {
        outcome = await applyPaymentDeletion(tx, input.paymentId);
      }

      if (outcome === 'AMOUNT_MISMATCH' || outcome === 'VERIFICATION_FAILED') {
        await notifyAsaasEventAnomaly(tx, { eventId: input.eventId, outcome });
      }
      await tx.asaasEvent.update({ where: { id: eventRow.id }, data: { processedAt: new Date(), outcome } });
      return { outcome };
    });
  } catch (error) {
    await persistWebhookError(input.eventId, input.eventType, payloadHash);
    throw error;
  }
}

import { createHash } from 'node:crypto';
import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { releaseBlocks } from '@/modules/billing/server/access-state';
import {
  OPERATIONAL_FEE_AMOUNT,
  getChargePaymentOutcome,
  getReportPaymentOutcome,
} from '@/modules/billing/domain/billing-rules';
import { asaasEventInputSchema } from '@/modules/billing/types';
import { verifyAsaasPayment } from '@/modules/billing/server/asaas-fetch-back';

/**
 * Webhook Asaas (Sprint F): idempotência por `event_id`, quitação de cobrança
 * ou relatório, estorno com devolução de taxa e liberação de blocos.
 * Ator do sistema é `null`; toda escrita é auditada com before/after.
 */

// ---------------------------------------------------------------------------
// Webhook Asaas (SISTEMA): idempotência por event_id + quitação/liberação
// ---------------------------------------------------------------------------

type WebhookResult = { readonly outcome: string };

export async function processAsaasEvent(rawInput: unknown): Promise<WebhookResult> {
  const parsed = asaasEventInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Payload de webhook inválido.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeSystemTransaction(async (tx) => {
    const payloadHash = createHash('sha256').update(JSON.stringify(input.payment)).digest('hex');

    let event;
    try {
      event = await tx.asaasEvent.create({
        data: { eventId: input.eventId, type: input.type, payloadHash },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) return { outcome: 'DUPLICATE' };
      throw error;
    }

    let outcome: string;
    try {
      if (input.type === 'PAYMENT_RECEIVED') {
        const verification = await verifyAsaasPayment(input.payment.charge);
        if (!verification.confirmed) {
          outcome = 'VERIFICATION_FAILED';
        } else {
          outcome = await applyPayment(tx, input.payment.charge);
        }
      } else {
        outcome = await applyPaymentDeletion(tx, input.payment.charge);
      }
    } catch (error) {
      await tx.asaasEvent.update({
        where: { id: event.id },
        data: { processedAt: new Date(), outcome: 'ERROR' },
      });
      throw error;
    }

    await tx.asaasEvent.update({
      where: { id: event.id },
      data: { processedAt: new Date(), outcome },
    });
    return { outcome };
  });
}

async function applyPayment(tx: TenantTransaction, asaasChargeId: string): Promise<string> {
  const charge = await tx.charge.findUnique({
    where: { asaasChargeId },
    include: { items: { select: { type: true } } },
  });
  if (charge !== null) {
    if (getChargePaymentOutcome(charge.status) === 'IGNORED') return 'IGNORED';
    const now = new Date();
    await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId },
      data: { status: 'PAGA', paidAt: now },
    });

    const hasFee = charge.items.some((line) => line.type === 'FEE');
    if (hasFee) {
      try {
        await tx.operationalFeeEntry.create({
          data: {
            organizationId: charge.organizationId,
            chargeId: charge.id,
            kind: 'APURADA',
            amount: OPERATIONAL_FEE_AMOUNT,
            reason: 'Taxa de boleto Asaas cobrada do consumidor.',
          },
        });
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error;
      }
    }

    const released = await releaseBlocks(tx, charge.organizationId, {
      scope: 'CONTA',
      consumerAccountId: charge.consumerAccountId,
      reason: 'Quitação da cobrança via webhook Asaas.',
    });

    await recordAudit(tx, null, charge.organizationId, {
      action: 'MARK_CHARGE_PAID',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: 'PAGA', paidAt: now, feeRegistered: hasFee, releasedBlocks: released },
    });
    return 'PROCESSED';
  }

  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report !== null) {
    if (getReportPaymentOutcome(report.status) === 'IGNORED') return 'IGNORED';
    const now = new Date();
    await tx.closingReport.update({
      where: { id: report.id, organizationId: report.organizationId },
      data: { status: 'QUITADO', paidAt: now },
    });
    const released = await releaseBlocks(tx, report.organizationId, {
      scope: 'INTEGRADOR',
      consumerAccountId: null,
      reason: 'Quitação do relatório de fechamento via webhook Asaas.',
    });

    await recordAudit(tx, null, report.organizationId, {
      action: 'QUIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
    });
    return 'PROCESSED';
  }

  return 'NOT_FOUND';
}

async function applyPaymentDeletion(tx: TenantTransaction, asaasChargeId: string): Promise<string> {
  const charge = await tx.charge.findUnique({
    where: { asaasChargeId },
    include: { items: { select: { type: true } }, feeEntries: { select: { kind: true } } },
  });
  if (charge !== null) {
    if (charge.status !== 'PAGA') return 'IGNORED';
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: charge.organizationId },
      data: { status: 'ESTORNADA', paidAt: null },
    });

    const hasFee = charge.items.some((line) => line.type === 'FEE');
    const alreadyApurada = charge.feeEntries.some((entry) => entry.kind === 'APURADA');
    const alreadyEstorno = charge.feeEntries.some((entry) => entry.kind === 'ESTORNO');
    if (hasFee && alreadyApurada && !alreadyEstorno) {
      try {
        await tx.operationalFeeEntry.create({
          data: {
            organizationId: charge.organizationId,
            chargeId: charge.id,
            kind: 'ESTORNO',
            amount: -OPERATIONAL_FEE_AMOUNT,
            reason: 'Estorno do pagamento: taxa apurada devolvida (ledger append-only).',
          },
        });
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error;
      }
    }

    await recordAudit(tx, null, charge.organizationId, {
      action: 'REFUND_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: 'PAGA' },
      after: { status: updated.status, feeReversed: hasFee && alreadyApurada && !alreadyEstorno },
    });
    return 'PROCESSED';
  }

  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report !== null) {
    if (report.status !== 'QUITADO') return 'IGNORED';
    await tx.closingReport.update({
      where: { id: report.id, organizationId: report.organizationId },
      data: { status: 'AGUARDANDO_PAGAMENTO', paidAt: null },
    });
    await recordAudit(tx, null, report.organizationId, {
      action: 'REFUND_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: 'QUITADO' },
      after: { status: 'AGUARDANDO_PAGAMENTO' },
    });
    return 'PROCESSED';
  }

  return 'NOT_FOUND';
}

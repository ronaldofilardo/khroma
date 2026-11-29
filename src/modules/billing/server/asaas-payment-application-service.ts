import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { releaseBlocks } from '@/modules/billing/server/access-block-service';
import { activateServicesForCharge } from '@/modules/billing/server/service-activation-service';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
import {
  OPERATIONAL_FEE_AMOUNT,
  getChargePaymentOutcome,
  getReportPaymentOutcome,
} from '@/modules/billing/domain/billing-rules';

/**
 * Quitação via webhook Asaas: cobrança do consumidor (com apuração da taxa
 * operacional e liberação de blocos) ou relatório de fechamento do SUPORTE.
 */
export async function applyPayment(tx: TenantTransaction, asaasChargeId: string): Promise<string> {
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

    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    // P2: a 1ª licença só ativa com a confirmação do SUPORTE (Etapa 4).
    const activation = isActivationCharge({ priorPaidChargesCount })
      ? { activatedCount: 0, activatedIds: [] as string[] }
      : await activateServicesForCharge(tx, charge, 'GATEWAY');

    await recordAudit(tx, null, charge.organizationId, {
      action: 'MARK_CHARGE_PAID',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: {
        status: 'PAGA',
        paidAt: now,
        feeRegistered: hasFee,
        releasedBlocks: released,
        activatedItems: activation.activatedCount,
      },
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

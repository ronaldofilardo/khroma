import type { TenantTransaction } from '@/server/tenant-transaction';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import type { ReportLineDraft } from './closing-report-lines-service';
import { buildIntegratorAsaasFeeLines } from './closing-integrator-asaas-fee-lines';

/** Uma linha de taxa por boleto Asaas pago desde o fechamento anterior, sem duplicar 1ªs licenças. */
export async function buildFeeLines(
  tx: TenantTransaction,
  organizationId: string,
  currentPeriod: string,
  excludeReportId?: string,
): Promise<ReportLineDraft[]> {
  const previousReport = await tx.closingReport.findFirst({
    where: {
      organizationId,
      status: { notIn: ['SUBSTITUIDO', 'CANCELADO'] },
      period: { not: currentPeriod },
    },
    orderBy: { generatedAt: 'desc' },
    select: { generatedAt: true },
  });

  const existingFeeLines =
    typeof tx.closingReportLine?.findMany === 'function'
      ? await tx.closingReportLine.findMany({
          where: {
            organizationId,
            type: 'FEE',
            chargeId: { not: null },
            report: {
              status: { notIn: ['SUBSTITUIDO', 'CANCELADO'] },
              ...(excludeReportId ? { id: { not: excludeReportId } } : {}),
            },
          },
          select: { chargeId: true },
        })
      : [];
  const billedChargeIds = new Set(
    (Array.isArray(existingFeeLines) ? existingFeeLines : [])
      .map((row) => row.chargeId)
      .filter((id): id is string => id !== null),
  );

  const paidCharges = await tx.charge.findMany({
    where: {
      organizationId,
      channel: 'ASAAS',
      status: 'PAGA',
      deletedAt: null,
      confirmedBy: null,
      boletoSentAt: null,
      paidAt: previousReport === null ? { not: null } : { gt: previousReport.generatedAt },
    },
    include: {
      items: { where: { type: 'FEE' }, select: { id: true } },
      consumerAccount: { select: { name: true } },
    },
    orderBy: { paidAt: 'asc' },
  });

  const legacyLines = paidCharges
    .filter((charge) => charge.items.length > 0 && !billedChargeIds.has(charge.id))
    .map((charge) => ({
      organizationId,
      type: 'FEE' as const,
      chargeId: charge.id,
      consumerAccountId: charge.consumerAccountId,
      description: `Taxa operacional R$ 2,00 — boleto de ${charge.consumerAccount.name} (${charge.period})`,
      quantity: 1,
      unitPrice: OPERATIONAL_FEE_AMOUNT,
      amount: OPERATIONAL_FEE_AMOUNT,
    }));
  const seenChargeIds = new Set(billedChargeIds);
  for (const line of legacyLines) {
    seenChargeIds.add(line.chargeId);
  }
  const integratorLines = await buildIntegratorAsaasFeeLines(tx, organizationId, seenChargeIds);
  return [...legacyLines, ...integratorLines];
}

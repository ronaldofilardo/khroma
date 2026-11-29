import type { TenantTransaction } from '@/server/tenant-transaction';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import type { ReportLineDraft } from './closing-report-lines-service';

/** Uma linha de taxa por boleto Asaas pago desde o fechamento anterior. */
export async function buildFeeLines(
  tx: TenantTransaction,
  organizationId: string,
): Promise<ReportLineDraft[]> {
  const previousReport = await tx.closingReport.findFirst({
    where: { organizationId },
    orderBy: { generatedAt: 'desc' },
    select: { generatedAt: true },
  });
  const paidCharges = await tx.charge.findMany({
    where: {
      organizationId,
      channel: 'ASAAS',
      status: 'PAGA',
      deletedAt: null,
      paidAt: previousReport === null ? { not: null } : { gt: previousReport.generatedAt },
    },
    include: {
      items: { where: { type: 'FEE' }, select: { id: true } },
      consumerAccount: { select: { name: true } },
    },
    orderBy: { paidAt: 'asc' },
  });

  return paidCharges
    .filter((charge) => charge.items.length > 0)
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
}

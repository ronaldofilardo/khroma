import type { TenantTransaction } from '@/server/tenant-transaction';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';
import type { ReportLineDraft } from './closing-report-lines-service';

/**
 * Apura taxas de R$ 2,00 para parcelas pagas no canal `INTEGRADOR_ASAAS`
 * (sem janela de data, sem exigir item `FEE` na fatura do cliente, excluindo
 * `isSandbox: true` e baixas manuais). Nunca expõe `Charge.totalAmount`.
 */
export async function buildIntegratorAsaasFeeLines(
  tx: TenantTransaction,
  organizationId: string,
  billedChargeIds: ReadonlySet<string>,
): Promise<ReportLineDraft[]> {
  if (typeof tx.charge?.findMany !== 'function') return [];

  const paidCharges = await tx.charge.findMany({
    where: {
      organizationId,
      channel: 'INTEGRADOR_ASAAS',
      isSandbox: false,
      status: 'PAGA',
      settlementSource: { in: ['ASAAS_WEBHOOK', 'ASAAS_SYNC'] },
      deletedAt: null,
    },
    select: {
      id: true,
      consumerAccountId: true,
      period: true,
      paidAt: true,
      installmentLabel: true,
      consumerAccount: { select: { name: true } },
    },
    orderBy: { paidAt: 'asc' },
  });

  if (!Array.isArray(paidCharges)) return [];

  return paidCharges
    .filter((charge) => !billedChargeIds.has(charge.id))
    .map((charge) => {
      const label =
        charge.installmentLabel && charge.installmentLabel.trim().length > 0
          ? charge.installmentLabel.trim()
          : `${charge.consumerAccount?.name ?? 'Cliente'} (${charge.period})`;
      return {
        organizationId,
        type: 'FEE' as const,
        chargeId: charge.id,
        consumerAccountId: charge.consumerAccountId,
        description: `Taxa operacional R$ 2,00 — ${label}`.slice(0, 200),
        quantity: 1,
        unitPrice: OPERATIONAL_FEE_AMOUNT,
        amount: OPERATIONAL_FEE_AMOUNT,
        feeChargePaidAt: charge.paidAt ?? null,
        installmentLabel: label.slice(0, 200),
      };
    });
}

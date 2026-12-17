import type { TenantTransaction } from '@/server/tenant-transaction';
import { periodBounds, toNumber, type ProductSeed } from './distribution-apuration-types';
import { loadManagerProfiles } from './distribution-activation-seeds';
import { appendProductContribution, resolveManagerMeta } from './distribution-seed-accumulator';

/**
 * Soma parcelas de comodato quitadas no caixa do período (`paidAt`),
 * ignorando parcelas já vinculadas a uma cobrança paga de ativação (1ª parcela)
 * para evitar dupla contagem.
 */
export async function collectPaidComodatoSeeds(
  tx: TenantTransaction,
  period: string,
  seeds: Map<string, ProductSeed>,
): Promise<void> {
  if (typeof tx.comodatoInstallment?.findMany !== 'function') return;

  const { start, end } = periodBounds(period);
  const installments = await tx.comodatoInstallment.findMany({
    where: {
      status: 'PAGA',
      paidAt: { gte: start, lt: end },
      comodatoCharge: { deletedAt: null },
    },
    select: {
      id: true,
      organizationId: true,
      managerId: true,
      amount: true,
      comodatoCharge: { select: { productId: true, quantity: true } },
      chargeItems: {
        where: { deletedAt: null, charge: { status: 'PAGA', deletedAt: null } },
        select: { id: true },
      },
    },
  });
  if (!Array.isArray(installments) || installments.length === 0) return;

  const managerProfiles = await loadManagerProfiles(
    tx,
    installments.map((entry) => entry.managerId),
  );

  for (const installment of installments) {
    if (Array.isArray(installment.chargeItems) && installment.chargeItems.length > 0) continue;
    const productId = installment.comodatoCharge?.productId;
    if (!productId) continue;

    const { managerName, managerCommissionPercent } = resolveManagerMeta(
      installment.managerId,
      managerProfiles,
    );
    const quantity = installment.comodatoCharge.quantity ?? 1;

    appendProductContribution(seeds, {
      productId,
      reportId: `comodato:${installment.id}`,
      organizationId: installment.organizationId,
      managerId: installment.managerId,
      managerName,
      managerCommissionPercent,
      quantity,
      effectiveUnits: quantity,
      amount: toNumber(installment.amount),
    });
  }
}

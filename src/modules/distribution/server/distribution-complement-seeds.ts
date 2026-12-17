import type { TenantTransaction } from '@/server/tenant-transaction';
import { periodBounds, toNumber, type ProductSeed } from './distribution-apuration-types';
import { loadManagerProfiles } from './distribution-activation-seeds';
import { appendProductContribution, resolveManagerMeta } from './distribution-seed-accumulator';

/**
 * Soma cobranças complementares quitadas no período (`paidAt`) à base de apuração,
 * recuperando linhas que haviam sido contestadas no fechamento original.
 */
export async function collectPaidComplementSeeds(
  tx: TenantTransaction,
  period: string,
  seeds: Map<string, ProductSeed>,
): Promise<void> {
  if (typeof tx.closingComplementCharge?.findMany !== 'function') return;

  const { start, end } = periodBounds(period);
  const complements = await tx.closingComplementCharge.findMany({
    where: { status: 'QUITADO', paidAt: { gte: start, lt: end } },
    select: {
      id: true,
      organizationId: true,
      report: { select: { managerId: true } },
      disputes: {
        where: { status: 'CONFIRMADA' },
        select: {
          line: { select: { productId: true, quantity: true, amount: true, informational: true } },
        },
      },
    },
  });
  if (!Array.isArray(complements) || complements.length === 0) return;

  const managerProfiles = await loadManagerProfiles(
    tx,
    complements.map((charge) => charge.report?.managerId ?? null),
  );

  for (const charge of complements) {
    const managerId = charge.report?.managerId ?? null;
    const { managerName, managerCommissionPercent } = resolveManagerMeta(managerId, managerProfiles);

    for (const dispute of charge.disputes) {
      const line = dispute.line;
      if (!line?.productId || line.informational === true) continue;
      appendProductContribution(seeds, {
        productId: line.productId,
        reportId: `complement:${charge.id}`,
        organizationId: charge.organizationId,
        managerId,
        managerName,
        managerCommissionPercent,
        quantity: line.quantity,
        effectiveUnits: line.quantity,
        amount: toNumber(line.amount),
      });
    }
  }
}

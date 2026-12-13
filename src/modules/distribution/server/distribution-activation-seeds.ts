import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber, type ProductSeed } from './distribution-apuration-types';

/** Carrega nomes de gestores em lote (1 consulta, sem N+1). */
export async function loadManagerNames(
  tx: TenantTransaction,
  managerIds: ReadonlyArray<string | null>,
): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(managerIds.filter((id): id is string => id !== null))];
  if (uniqueIds.length === 0) return new Map();
  const orgs = await tx.organization.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, name: true },
  });
  return new Map(orgs.map((org) => [org.id, org.name]));
}

/**
 * Soma 1ªs licenças cheias pagas no período à base da apuração e suas taxas Asaas
 * ao total excluído da base (S1-01).
 */
export async function collectPaidActivationSeeds(
  tx: TenantTransaction,
  period: string,
  seeds: Map<string, ProductSeed>,
  initialFeeExcluded: number,
): Promise<number> {
  if (typeof tx.charge?.findMany !== 'function') return initialFeeExcluded;
  const charges = await tx.charge.findMany({
    where: {
      period,
      status: 'PAGA',
      deletedAt: null,
      OR: [{ confirmedBy: { not: null } }, { boletoSentAt: { not: null } }],
    },
    select: {
      id: true,
      organizationId: true,
      managerId: true,
      items: {
        where: { deletedAt: null },
        select: { type: true, productId: true, quantity: true, amount: true },
      },
    },
  });

  const managerNames = await loadManagerNames(
    tx,
    charges.map((charge) => charge.managerId),
  );
  let feeExcludedAmount = initialFeeExcluded;

  for (const charge of charges) {
    const managerName = charge.managerId ? (managerNames.get(charge.managerId) ?? 'Gestor') : null;
    const key = `activation:${charge.id}`;
    for (const entry of charge.items) {
      const amount = toNumber(entry.amount);
      if (entry.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + amount) * 100) / 100;
        continue;
      }
      if (entry.type !== 'SERVICO' || entry.productId === null) continue;
      const seed =
        seeds.get(entry.productId) ??
        { productId: entry.productId, code: '', name: '', contributions: [], rules: [] };
      const existing = seed.contributions.find((contrib) => contrib.reportId === key);
      if (existing) {
        existing.amount = Math.round((existing.amount + amount) * 100) / 100;
        existing.licenseCount += entry.quantity;
      } else {
        seed.contributions.push({
          reportId: key,
          organizationId: charge.organizationId,
          managerId: charge.managerId,
          managerName,
          licenseCount: entry.quantity,
          amount,
        });
      }
      seeds.set(entry.productId, seed);
    }
  }

  return feeExcludedAmount;
}

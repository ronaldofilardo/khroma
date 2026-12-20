import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber, type ProductSeed } from './distribution-apuration-types';
import {
  appendProductContribution,
  resolveManagerMeta,
  type ManagerProfile,
} from './distribution-seed-accumulator';

export type { ManagerProfile };

/** Carrega nomes e percentual de comissão dos gestores em lote (1 consulta, sem N+1). */
export async function loadManagerProfiles(
  tx: TenantTransaction,
  managerIds: ReadonlyArray<string | null>,
): Promise<Map<string, ManagerProfile>> {
  const uniqueIds = [...new Set(managerIds.filter((id): id is string => id !== null))];
  if (uniqueIds.length === 0) return new Map();
  const orgs = await tx.organization.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, name: true, commissionPercent: true },
  });
  return new Map(
    orgs.map((org) => [
      org.id,
      {
        name: org.name,
        commissionPercent: org.commissionPercent !== undefined ? toNumber(org.commissionPercent) : 0,
      },
    ]),
  );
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
      channel: { not: 'INTEGRADOR_ASAAS' },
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

  const managerProfiles = await loadManagerProfiles(tx, charges.map((chg) => chg.managerId));
  let feeExcludedAmount = initialFeeExcluded;

  for (const charge of charges) {
    const { managerName, managerCommissionPercent } = resolveManagerMeta(charge.managerId, managerProfiles);
    for (const entry of charge.items) {
      const amount = toNumber(entry.amount);
      if (entry.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + amount) * 100) / 100;
        continue;
      }
      if ((entry.type !== 'SERVICO' && entry.type !== 'COMODATO') || entry.productId === null) continue;
      appendProductContribution(seeds, {
        productId: entry.productId,
        reportId: `activation:${charge.id}`,
        organizationId: charge.organizationId,
        managerId: charge.managerId,
        managerName,
        managerCommissionPercent,
        quantity: entry.quantity,
        effectiveUnits: entry.quantity,
        amount,
      });
    }
  }
  return feeExcludedAmount;
}

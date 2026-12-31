import type { TenantTransaction } from '@/server/tenant-transaction';

type ChargeItemWithLinks = {
  readonly contractItemId?: string | null;
  readonly contractItemLinks?: ReadonlyArray<{ readonly contractItemId: string }>;
};

/**
 * Resolve os IDs de ContractItem cobertos por uma cobrança:
 * lê ChargeItemContractItem (linhas agregadas) com fallback legado
 * para ChargeItem.contractItemId.
 */
export async function resolveBilledContractItemIds(
  tx: TenantTransaction,
  chargeId: string,
): Promise<string[]> {
  if (typeof tx.chargeItem?.findMany !== 'function') return [];
  const billedLines = await tx.chargeItem.findMany({
    where: { chargeId, type: { in: ['SERVICO', 'COMODATO'] }, deletedAt: null },
    select: {
      contractItemId: true,
      contractItemLinks: { select: { contractItemId: true } },
    },
  });
  const lines = Array.isArray(billedLines) ? (billedLines as ChargeItemWithLinks[]) : [];
  const collected = lines.flatMap((line) => {
    const fromLinks = Array.isArray(line.contractItemLinks)
      ? line.contractItemLinks.map((link) => link.contractItemId)
      : [];
    return line.contractItemId ? [...fromLinks, line.contractItemId] : fromLinks;
  });
  return [...new Set(collected.filter(Boolean))];
}

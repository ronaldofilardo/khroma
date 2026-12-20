import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber } from '@/modules/billing/server/amount';
import type { ReportLineDraft } from './closing-report-lines-service';

/**
 * Seção 1 do fechamento: 1ªs licenças "cheias" já pagas na ativação durante o período.
 * Entram apenas como prestação de contas (`informational: true`), sem somar no boleto.
 */
export async function buildFirstLicenseInfoLines(
  tx: TenantTransaction,
  organizationId: string,
  period: string,
): Promise<ReportLineDraft[]> {
  if (typeof tx.charge?.findMany !== 'function') return [];

  const paidActivations = await tx.charge.findMany({
    where: {
      organizationId,
      period,
      status: 'PAGA',
      channel: { not: 'INTEGRADOR_ASAAS' },
      deletedAt: null,
      OR: [{ confirmedBy: { not: null } }, { boletoSentAt: { not: null } }],
    },
    select: {
      id: true,
      consumerAccountId: true,
      consumerAccount: { select: { name: true } },
      items: {
        where: { deletedAt: null },
        select: {
          type: true,
          productId: true,
          contractItemId: true,
          quantity: true,
          amount: true,
          description: true,
        },
      },
    },
    orderBy: { paidAt: 'asc' },
  });

  const lines: ReportLineDraft[] = [];
  if (!Array.isArray(paidActivations)) return lines;
  for (const charge of paidActivations) {
    if (!Array.isArray(charge.items)) continue;
    const accountName = charge.consumerAccount?.name ?? 'Conta';
    for (const entry of charge.items) {
      if ((entry.type !== 'SERVICO' && entry.type !== 'COMODATO') || !entry.productId) continue;
      const amount = toNumber(entry.amount);
      const quantity = entry.quantity > 0 ? entry.quantity : 1;
      lines.push({
        organizationId,
        type: 'LICENSE',
        contractItemId: entry.contractItemId ?? null,
        productId: entry.productId,
        consumerAccountId: charge.consumerAccountId,
        chargeId: charge.id,
        description: `[1ª Licença Paga] ${accountName} — ${entry.description}`.slice(0, 200),
        quantity,
        unitPrice: Math.round((amount / quantity) * 100) / 100,
        amount,
        licenseCycle: 1,
        informational: true,
      });
    }
  }
  return lines;
}

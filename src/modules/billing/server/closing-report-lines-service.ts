import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber } from '@/modules/billing/server/amount';
import { Prisma } from '@prisma/client';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { ValidationError } from '@/server/errors';
import { filterEligibleLicenseItems } from '@/modules/billing/domain/eligible-license-items';
import { FATURABLE_ITEMS_WHERE, hasNonNullProductId } from './faturable-query';

export type ReportLineDraft = Prisma.ClosingReportLineCreateWithoutReportInput & {
  readonly amount: number;
};

/** Retrato do fechamento (D-16): uma linha por ativo LIGADO com preço vigente. */
export async function buildLicenseLines(
  tx: TenantTransaction,
  organizationId: string,
  now: Date,
): Promise<ReportLineDraft[]> {
  const accounts = await tx.consumerAccount.findMany({
    where: { organizationId, deletedAt: null },
    orderBy: { name: 'asc' },
    include: {
      items: {
        where: FATURABLE_ITEMS_WHERE,
        include: {
          product: {
            select: { code: true, active: true, isHardware: true, hasComodato: true, licensePrices: true },
          },
        },
      },
    },
  });

  const missingCodes: string[] = [];
  const lines: ReportLineDraft[] = [];
  for (const account of accounts) {
    for (const asset of filterEligibleLicenseItems(account.items).filter(hasNonNullProductId)) {
      const price = findCurrentLicensePrice(asset.product.licensePrices, now);
      if (price === null) {
        if (!missingCodes.includes(asset.product.code)) missingCodes.push(asset.product.code);
        continue;
      }
      const unitPrice = toNumber(price.amount);
      lines.push({
        organizationId,
        type: 'LICENSE',
        contractItemId: asset.id,
        productId: asset.productId,
        consumerAccountId: account.id,
        description: `${account.name} — ${asset.description}`.slice(0, 200),
        quantity: 1,
        unitPrice,
        amount: unitPrice,
      });
    }
  }
  if (missingCodes.length > 0) {
    const message = `Licença sem preço vigente: ${missingCodes.join(', ')}. Cadastre o preço no SUPORTE antes de gerar o fechamento.`;
    throw new ValidationError(message, { period: [message] });
  }
  return lines;
}

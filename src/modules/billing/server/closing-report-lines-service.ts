import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber } from '@/modules/billing/server/amount';
import { Prisma } from '@prisma/client';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { ValidationError } from '@/server/errors';
import { filterEligibleLicenseItems } from '@/modules/billing/domain/eligible-license-items';
import { buildFaturableItemsWhere, hasNonNullProductId } from './faturable-query';
import { getLicenseTiming } from '@/modules/billing/domain/license-cycle-rules';
import { buildLicenseDraft } from './closing-license-line-draft';

export type ReportLineDraft = Prisma.ClosingReportLineCreateWithoutReportInput & {
  readonly amount: number;
};

/**
 * Linhas de licença do fechamento: só 2ª (pro-rata) e 3ª+ (cheia). A 1ª
 * já foi paga na ativação e fica fora.
 */
export async function buildLicenseLines(
  tx: TenantTransaction,
  organizationId: string,
  now: Date,
  period: string,
): Promise<ReportLineDraft[]> {
  const accounts = await tx.consumerAccount.findMany({
    where: { organizationId, deletedAt: null },
    orderBy: { name: 'asc' },
    include: {
      items: {
        where: buildFaturableItemsWhere(true),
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
      const timing = getLicenseTiming(asset.enabledAt, period);
      if (timing.kind === 'SKIP') continue;
      const price = findCurrentLicensePrice(
        asset.product.licensePrices,
        now,
        account.contractTermMonths ?? 24,
      );
      if (price === null) {
        if (!missingCodes.includes(asset.product.code)) missingCodes.push(asset.product.code);
        continue;
      }
      const unitPrice = toNumber(price.amount);
      lines.push(buildLicenseDraft({ organizationId, account, asset, timing, unitPrice }));
    }
  }
  if (missingCodes.length > 0) {
    const message = `Licença sem preço vigente: ${missingCodes.join(', ')}. Cadastre o preço no SUPORTE antes de gerar o fechamento.`;
    throw new ValidationError(message, { period: [message] });
  }
  return lines;
}

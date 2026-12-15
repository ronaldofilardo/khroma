import type { TenantTransaction } from '@/server/tenant-transaction';
import { CATALOG_TERM_PRICES } from '@/modules/catalog/catalog-seed-term-prices';
import { CONTRACT_TERM_OPTIONS } from '@/modules/catalog/domain/contract-term-rules';

/** Sincroniza os preços vigentes de 24, 36 e 48 meses de um produto no seed. */
export async function syncProductTermPrices(
  tx: TenantTransaction,
  productId: string,
  productCode: string,
  fallback24Amount: number,
  now: Date,
): Promise<void> {
  const byTerm = CATALOG_TERM_PRICES[productCode];
  for (const termMonths of CONTRACT_TERM_OPTIONS) {
    const targetAmount = byTerm ? byTerm[termMonths] : termMonths === 24 ? fallback24Amount : null;
    if (targetAmount === null) continue;
    const current = await tx.licensePrice.findFirst({
      where: { productId, termMonths, validTo: null },
      orderBy: { validFrom: 'desc' },
    });
    if (current !== null && Number(current.amount) === targetAmount) continue;
    if (current !== null) {
      await tx.licensePrice.update({ where: { id: current.id }, data: { validTo: now } });
    }
    await tx.licensePrice.create({ data: { productId, termMonths, amount: targetAmount, validFrom: now } });
  }
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ComodatoPriceRowInput } from '@/modules/catalog/domain/comodato-version-rules';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';

type OpenPriceRow = {
  readonly id: string;
  readonly productId: string;
  readonly termMonths: number;
  readonly amount: { toString(): string };
};

export function buildCurrentMapFromLicensePrices(
  openPrices: readonly OpenPriceRow[],
): Map<string, ComodatoPriceRowInput> {
  const result = new Map<string, ComodatoPriceRowInput>();
  for (const row of openPrices) {
    const existing = result.get(row.productId) ?? {
      productId: row.productId,
      price24: null,
      price36: null,
      price48: null,
    };
    const amount = Number(String(row.amount));
    result.set(row.productId, {
      ...existing,
      ...(row.termMonths === 24 ? { price24: amount } : {}),
      ...(row.termMonths === 36 ? { price36: amount } : {}),
      ...(row.termMonths === 48 ? { price48: amount } : {}),
    });
  }
  return result;
}

export function buildMergedSnapshot(
  activeProductIds: readonly string[],
  currentByProduct: ReadonlyMap<string, ComodatoPriceRowInput>,
  submittedEntries: readonly ComodatoPriceRowInput[],
): ComodatoPriceRowInput[] {
  const submittedMap = new Map(submittedEntries.map((entry) => [entry.productId, entry]));
  return activeProductIds.map((productId) => {
    const submitted = submittedMap.get(productId);
    if (submitted) return submitted;
    return currentByProduct.get(productId) ?? { productId, price24: null, price36: null, price48: null };
  });
}

async function syncTermPriceEntry(
  tx: TenantTransaction,
  productId: string,
  termMonths: ContractTermMonths,
  nextAmount: number | null,
  effectiveFrom: Date,
): Promise<boolean> {
  const openPrice = await tx.licensePrice.findFirst({
    where: { productId, termMonths, validTo: null },
    orderBy: { validFrom: 'desc' },
    select: { id: true, amount: true },
  });
  const prevAmount = openPrice !== null ? Number(String(openPrice.amount)) : null;
  if (prevAmount === null && nextAmount === null) return false;
  if (prevAmount !== null && nextAmount !== null && Math.abs(prevAmount - nextAmount) <= 0.005) {
    return false;
  }

  if (openPrice !== null) {
    await tx.licensePrice.update({ where: { id: openPrice.id }, data: { validTo: effectiveFrom } });
  }
  if (nextAmount !== null) {
    await tx.licensePrice.create({
      data: { productId, termMonths, amount: nextAmount, validFrom: effectiveFrom },
    });
  }
  return true;
}

export async function syncSnapshotToLicensePrices(
  tx: TenantTransaction,
  snapshot: readonly ComodatoPriceRowInput[],
  effectiveFrom: Date,
): Promise<number> {
  let changedProducts = 0;
  for (const row of snapshot) {
    const changed24 = await syncTermPriceEntry(tx, row.productId, 24, row.price24, effectiveFrom);
    const changed36 = await syncTermPriceEntry(tx, row.productId, 36, row.price36, effectiveFrom);
    const changed48 = await syncTermPriceEntry(tx, row.productId, 48, row.price48, effectiveFrom);
    if (changed24 || changed36 || changed48) changedProducts += 1;
  }
  return changedProducts;
}

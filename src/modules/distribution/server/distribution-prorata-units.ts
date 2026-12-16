import type { TenantTransaction } from '@/server/tenant-transaction';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { toNumber, type ReportSnapshot } from './distribution-apuration-types';

type ProrataContext = {
  readonly accountTerms: ReadonlyMap<string, number>;
  readonly pricesByProduct: ReadonlyMap<
    string,
    readonly { readonly termMonths: number; readonly validFrom: Date; readonly validTo: Date | null; readonly amount: number }[]
  >;
};

export async function loadProrataContext(
  tx: TenantTransaction,
  reports: readonly ReportSnapshot[],
): Promise<ProrataContext | null> {
  const prorataLines = reports.flatMap((rep) =>
    rep.lines.filter((line) => line.type === 'LICENSE' && line.licenseCycle === 2 && line.productId !== null),
  );
  if (prorataLines.length === 0) return null;
  if (typeof tx.consumerAccount?.findMany !== 'function' || typeof tx.licensePrice?.findMany !== 'function') {
    return null;
  }

  const accountIds = [...new Set(prorataLines.map((line) => line.consumerAccountId).filter((id): id is string => Boolean(id)))];
  const productIds = [...new Set(prorataLines.map((line) => line.productId).filter((id): id is string => Boolean(id)))];

  const [accounts, prices] = await Promise.all([
    accountIds.length > 0
      ? tx.consumerAccount.findMany({
          where: { id: { in: accountIds } },
          select: { id: true, contractTermMonths: true },
        })
      : Promise.resolve([]),
    productIds.length > 0
      ? tx.licensePrice.findMany({
          where: { productId: { in: productIds } },
          select: { productId: true, termMonths: true, validFrom: true, validTo: true, amount: true },
        })
      : Promise.resolve([]),
  ]);

  const accountTerms = new Map(accounts.map((acc) => [acc.id, acc.contractTermMonths ?? 24]));
  const pricesByProduct = new Map<
    string,
    { termMonths: number; validFrom: Date; validTo: Date | null; amount: number }[]
  >();
  for (const row of prices) {
    const bucket = pricesByProduct.get(row.productId) ?? [];
    bucket.push({
      termMonths: row.termMonths,
      validFrom: row.validFrom,
      validTo: row.validTo,
      amount: toNumber(row.amount),
    });
    pricesByProduct.set(row.productId, bucket);
  }
  return { accountTerms, pricesByProduct };
}

export function resolveEffectiveUnits(
  line: ReportSnapshot['lines'][number],
  amount: number,
  context: ProrataContext | null,
  at: Date,
): number {
  if (line.licenseCycle !== 2 || !context || !line.productId) {
    return line.quantity;
  }
  const termMonths = line.consumerAccountId ? (context.accountTerms.get(line.consumerAccountId) ?? 24) : 24;
  const productPrices = context.pricesByProduct.get(line.productId) ?? [];
  const current = findCurrentLicensePrice(productPrices, at, termMonths);
  if (!current || current.amount <= 0) return line.quantity;
  const ratio = Math.min(1, Math.max(0, amount / current.amount));
  return Math.round(ratio * line.quantity * 10000) / 10000;
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';

type TermPriceSyncInput = {
  readonly priceAmount?: number;
  readonly priceAmount36?: number;
  readonly priceAmount48?: number;
  readonly priceValidFrom?: Date;
};

async function syncSingleTermPrice(
  tx: TenantTransaction,
  productId: string,
  termMonths: ContractTermMonths,
  newAmount: number | undefined,
  now: Date,
): Promise<void> {
  if (newAmount === undefined || newAmount <= 0) return;
  const currentPrice = await tx.licensePrice.findFirst({
    where: { productId, termMonths, validTo: null },
    orderBy: { validFrom: 'desc' },
  });
  if (currentPrice !== null && Number(currentPrice.amount) === newAmount) return;

  if (currentPrice !== null) {
    await tx.licensePrice.update({ where: { id: currentPrice.id }, data: { validTo: now } });
  }
  await tx.licensePrice.create({
    data: { productId, termMonths, amount: newAmount, validFrom: now },
  });
}

/** Sincroniza os preços vigentes do produto (24, 36 e 48 meses). */
export async function syncFullProductPrice(
  tx: TenantTransaction,
  productId: string,
  newAmount?: number,
  extraTerms?: { readonly priceAmount36?: number; readonly priceAmount48?: number },
) {
  const now = new Date();
  await syncSingleTermPrice(tx, productId, 24, newAmount, now);
  await syncSingleTermPrice(tx, productId, 36, extraTerms?.priceAmount36, now);
  await syncSingleTermPrice(tx, productId, 48, extraTerms?.priceAmount48, now);
}

/** Grava os preços iniciais (24, 36 e 48 meses) do produto recém-criado. */
export async function attachInitialPrice(
  tx: TenantTransaction,
  productId: string,
  input: TermPriceSyncInput,
) {
  const validFrom = input.priceValidFrom ?? new Date();
  const entries: readonly [ContractTermMonths, number | undefined][] = [
    [24, input.priceAmount],
    [36, input.priceAmount36],
    [48, input.priceAmount48],
  ];
  for (const [termMonths, amount] of entries) {
    if (amount === undefined || amount <= 0) continue;
    await tx.licensePrice.create({
      data: { productId, termMonths, amount, validFrom },
    });
  }
}

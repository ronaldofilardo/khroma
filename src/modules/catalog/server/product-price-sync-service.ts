import type { TenantTransaction } from '@/server/tenant-transaction';

/** Sincroniza o preço vigente do produto: fecha o anterior e cria o novo (Sprint B). */
export async function syncFullProductPrice(
  tx: TenantTransaction,
  productId: string,
  newAmount?: number,
) {
  if (newAmount === undefined || newAmount <= 0) return;
  const currentPrice = await tx.licensePrice.findFirst({
    where: { productId, validTo: null },
    orderBy: { validFrom: 'desc' },
  });

  if (currentPrice !== null && Number(currentPrice.amount) === newAmount) {
    return;
  }

  const now = new Date();
  if (currentPrice !== null) {
    await tx.licensePrice.update({
      where: { id: currentPrice.id },
      data: { validTo: now },
    });
  }

  await tx.licensePrice.create({
    data: {
      productId,
      amount: newAmount,
      validFrom: now,
    },
  });
}

/** Grava o preço inicial do produto recém-criado. */
export async function attachInitialPrice(
  tx: TenantTransaction,
  productId: string,
  input: { priceAmount?: number; priceValidFrom?: Date },
) {
  if (input.priceAmount === undefined || input.priceAmount <= 0) return;
  await tx.licensePrice.create({
    data: {
      productId,
      amount: input.priceAmount,
      validFrom: input.priceValidFrom ?? new Date(),
    },
  });
}

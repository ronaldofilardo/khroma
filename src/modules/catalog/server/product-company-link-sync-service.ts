import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Sincroniza o vínculo produto↔empresa responsável e o repasse:
 * fecha o vínculo vigente e cria o novo quando empresa ou valor muda (Sprint B).
 */
export async function syncFullProductCompanyLink(
  tx: TenantTransaction,
  productId: string,
  targetCompanyId?: string | null,
  repassAmount?: number,
) {
  if (targetCompanyId === undefined) return;
  const currentLink = await tx.productCompanyLink.findFirst({
    where: { productId, validTo: null },
    orderBy: { validFrom: 'desc' },
  });

  const now = new Date();
  if (targetCompanyId === null) {
    if (currentLink !== null) {
      await tx.productCompanyLink.update({
        where: { id: currentLink.id },
        data: { validTo: now },
      });
    }
    return;
  }

  const targetRepass = repassAmount ?? 0;
  if (
    currentLink !== null &&
    currentLink.companyId === targetCompanyId &&
    Number(currentLink.repassAmount) === targetRepass
  ) {
    return;
  }

  if (currentLink !== null) {
    await tx.productCompanyLink.update({
      where: { id: currentLink.id },
      data: { validTo: now },
    });
  }

  await tx.productCompanyLink.create({
    data: {
      productId,
      companyId: targetCompanyId,
      repassAmount: targetRepass,
      validFrom: now,
    },
  });
}

/** Grava o vínculo inicial do produto recém-criado. */
export async function attachInitialLink(
  tx: TenantTransaction,
  productId: string,
  input: { companyId?: string; repassAmount?: number; linkValidFrom?: Date },
) {
  if (input.companyId === undefined) return;
  await tx.productCompanyLink.create({
    data: {
      productId,
      companyId: input.companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: input.linkValidFrom ?? new Date(),
    },
  });
}

import type { TenantTransaction } from '@/server/tenant-transaction';

export async function loadProductCatalog(tx: TenantTransaction, productIds: string[]) {
  const [products, participations, companyLinks] = await Promise.all([
    tx.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
      select: { id: true, code: true, name: true },
    }),
    tx.productParticipation.findMany({
      where: { productId: { in: productIds }, status: 'APROVADA' },
      select: {
        productId: true,
        companyId: true,
        termMonths: true,
        actor: true,
        role: true,
        sharePercent: true,
        shareAmount: true,
        status: true,
        validFrom: true,
        validTo: true,
        company: { select: { name: true } },
      },
    }),
    tx.productCompanyLink.findMany({
      where: { productId: { in: productIds } },
      select: {
        productId: true,
        companyId: true,
        validFrom: true,
        validTo: true,
        company: { select: { name: true } },
      },
    }),
  ]);
  return { products, participations, companyLinks };
}

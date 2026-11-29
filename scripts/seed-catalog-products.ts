import type { TenantTransaction } from '@/server/tenant-transaction';
import type { CatalogProductDefinition } from '@/modules/catalog/catalog-seed-definitions';

/**
 * Sincronização de um produto do catálogo (upsert + preço vigente + repasses).
 * Script de provisionamento: uma rotina por responsabilidade (R-03).
 */
export async function upsertCatalogProduct(
  tx: TenantTransaction,
  definition: CatalogProductDefinition,
  companyId?: string,
): Promise<string> {
  const now = new Date();
  const product = await tx.product.upsert({
    where: { code: definition.code },
    update: {
      name: definition.name,
      isHardware: definition.isHardware,
      hasComodato: definition.hasComodato ?? false,
      comodatoMonths: definition.comodatoMonths ? definition.comodatoMonths[0] : null,
      active: true,
    },
    create: {
      code: definition.code,
      name: definition.name,
      isHardware: definition.isHardware,
      hasComodato: definition.hasComodato ?? false,
      comodatoMonths: definition.comodatoMonths ? definition.comodatoMonths[0] : null,
      active: true,
    },
    select: { id: true },
  });

  await syncLicensePrice(tx, product.id, definition.total, now);

  if (companyId) {
    await syncCompanyLink(tx, product.id, companyId, now);
  }

  for (const participation of definition.participations) {
    await syncParticipation(tx, product.id, definition.total, participation, now);
  }

  return product.id;
}

async function syncLicensePrice(tx: TenantTransaction, productId: string, total: number, now: Date): Promise<void> {
  const currentPrice = await tx.licensePrice.findFirst({
    where: { productId, validTo: null },
    orderBy: { validFrom: 'desc' },
  });
  if (currentPrice === null || Number(currentPrice.amount) !== total) {
    if (currentPrice !== null) {
      await tx.licensePrice.update({ where: { id: currentPrice.id }, data: { validTo: now } });
    }
    await tx.licensePrice.create({ data: { productId, amount: total, validFrom: now } });
  }
}

async function syncCompanyLink(tx: TenantTransaction, productId: string, companyId: string, now: Date): Promise<void> {
  const link = await tx.productCompanyLink.findFirst({
    where: { productId, validTo: null },
  });
  if (link === null || link.companyId !== companyId) {
    if (link !== null) {
      await tx.productCompanyLink.update({ where: { id: link.id }, data: { validTo: now } });
    }
    await tx.productCompanyLink.create({
      data: { productId, companyId, validFrom: now },
    });
  }
}

async function syncParticipation(
  tx: TenantTransaction,
  productId: string,
  total: number,
  participation: CatalogProductDefinition['participations'][number],
  now: Date,
): Promise<void> {
  const sharePercent = Math.min(100, Math.round((participation.amount / total) * 10000) / 100);
  const existing = await tx.productParticipation.findFirst({
    where: { productId, role: participation.role, validTo: null },
  });
  if (existing === null) {
    await tx.productParticipation.create({
      data: {
        productId,
        actor: participation.actor,
        role: participation.role,
        shareAmount: participation.amount,
        sharePercent,
        status: 'APROVADA',
        validFrom: now,
      },
    });
  } else if (Number(existing.shareAmount) !== participation.amount) {
    await tx.productParticipation.update({
      where: { id: existing.id },
      data: { shareAmount: participation.amount, sharePercent, status: 'APROVADA' },
    });
  }
}

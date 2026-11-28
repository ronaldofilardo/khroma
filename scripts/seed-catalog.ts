import { prisma } from '@/lib/prisma';
import { executeOperatorTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import {
  CATALOG_PRODUCTS,
  type CatalogProductDefinition,
} from '@/modules/catalog/catalog-seed-data';
import { seedCompanies } from './seed-companies';

async function syncProductItem(
  tx: TenantTransaction,
  item: CatalogProductDefinition,
  companyId?: string,
): Promise<string> {
  const now = new Date();
  const product = await tx.product.upsert({
    where: { code: item.code },
    update: {
      name: item.name,
      isHardware: item.isHardware,
      hasComodato: item.hasComodato ?? false,
      comodatoMonths: item.comodatoMonths ? item.comodatoMonths[0] : null,
      active: true,
    },
    create: {
      code: item.code,
      name: item.name,
      isHardware: item.isHardware,
      hasComodato: item.hasComodato ?? false,
      comodatoMonths: item.comodatoMonths ? item.comodatoMonths[0] : null,
      active: true,
    },
    select: { id: true },
  });

  const currentPrice = await tx.licensePrice.findFirst({
    where: { productId: product.id, validTo: null },
    orderBy: { validFrom: 'desc' },
  });
  if (currentPrice === null || Number(currentPrice.amount) !== item.total) {
    if (currentPrice !== null) {
      await tx.licensePrice.update({ where: { id: currentPrice.id }, data: { validTo: now } });
    }
    await tx.licensePrice.create({
      data: { productId: product.id, amount: item.total, validFrom: now },
    });
  }

  if (companyId) {
    const link = await tx.productCompanyLink.findFirst({
      where: { productId: product.id, validTo: null },
    });
    if (link === null || link.companyId !== companyId) {
      if (link !== null) {
        await tx.productCompanyLink.update({ where: { id: link.id }, data: { validTo: now } });
      }
      await tx.productCompanyLink.create({
        data: { productId: product.id, companyId, validFrom: now },
      });
    }
  }

  for (const part of item.participations) {
    const sharePercent = Math.min(100, Math.round((part.amount / item.total) * 10000) / 100);
    const existing = await tx.productParticipation.findFirst({
      where: { productId: product.id, role: part.role, validTo: null },
    });
    if (existing === null) {
      await tx.productParticipation.create({
        data: {
          productId: product.id,
          actor: part.actor,
          role: part.role,
          shareAmount: part.amount,
          sharePercent,
          status: 'APROVADA',
          validFrom: now,
        },
      });
    } else if (Number(existing.shareAmount) !== part.amount) {
      await tx.productParticipation.update({
        where: { id: existing.id },
        data: { shareAmount: part.amount, sharePercent, status: 'APROVADA' },
      });
    }
  }

  return product.id;
}

async function syncProductLinks(tx: TenantTransaction, productMap: Map<string, string>) {
  for (const item of CATALOG_PRODUCTS) {
    if (!item.serviceLinks || item.serviceLinks.length === 0) continue;
    const hardwareId = productMap.get(item.code);
    if (!hardwareId) continue;

    for (const link of item.serviceLinks) {
      const serviceId = productMap.get(link.serviceCode);
      if (!serviceId) continue;

      await tx.productServiceLink.upsert({
        where: { hardwareId_serviceId: { hardwareId, serviceId } },
        update: { kind: link.kind },
        create: { hardwareId, serviceId, kind: link.kind },
      });
    }
  }
}

export async function runCatalogSeed() {
  await executeOperatorTransaction(async (tx) => {
    const companyMap = await seedCompanies(tx);
    const productMap = new Map<string, string>();

    for (const item of CATALOG_PRODUCTS) {
      const productId = await syncProductItem(
        tx,
        item,
        companyMap.get(item.supplierName.toUpperCase()),
      );
      productMap.set(item.code, productId);
    }

    await syncProductLinks(tx, productMap);
  });
  process.stdout.write(`Sucesso: ${CATALOG_PRODUCTS.length} itens sincronizados.\n`);
}

if (process.argv[1]?.includes('seed-catalog')) {
  runCatalogSeed().finally(() => prisma.$disconnect());
}

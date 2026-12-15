import { prisma } from '@/lib/prisma';
import { executeOperatorTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { CATALOG_PRODUCTS } from '@/modules/catalog/catalog-seed-data';
import { seedCompanies } from './seed-companies';
import { upsertCatalogProduct } from './seed-catalog-products';

/** Orquestrador do seed do catálogo: empresas, produtos e vínculos de serviço (R-03). */
async function linkCatalogServices(tx: TenantTransaction, productMap: Map<string, string>) {
  for (const definition of CATALOG_PRODUCTS) {
    const hardwareId = productMap.get(definition.code);
    if (!hardwareId) continue;

    const links = definition.serviceLinks ?? [];
    if (links.length === 0) {
      if (definition.isHardware) {
        await tx.productServiceLink.deleteMany({ where: { hardwareId } });
      }
      continue;
    }

    const validServiceIds: string[] = [];
    for (const serviceLink of links) {
      const serviceId = productMap.get(serviceLink.serviceCode);
      if (!serviceId) continue;
      validServiceIds.push(serviceId);

      await tx.productServiceLink.upsert({
        where: { hardwareId_serviceId: { hardwareId, serviceId } },
        update: { kind: serviceLink.kind },
        create: { hardwareId, serviceId, kind: serviceLink.kind },
      });
    }

    await tx.productServiceLink.deleteMany({
      where: { hardwareId, serviceId: { notIn: validServiceIds } },
    });
  }
}

export async function runCatalogSeed() {
  await executeOperatorTransaction(async (tx) => {
    const companyMap = await seedCompanies(tx);
    const productMap = new Map<string, string>();

    for (const definition of CATALOG_PRODUCTS) {
      const productId = await upsertCatalogProduct(
        tx,
        definition,
        companyMap.get(definition.supplierName.toUpperCase()),
      );
      productMap.set(definition.code, productId);
    }

    await linkCatalogServices(tx, productMap);
  });
  process.stdout.write(`Sucesso: ${CATALOG_PRODUCTS.length} itens sincronizados.\n`);
}

if (process.argv[1]?.includes('seed-catalog')) {
  runCatalogSeed().finally(() => prisma.$disconnect());
}

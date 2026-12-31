import type { TenantTransaction } from '@/server/tenant-transaction';
import { getCachedPartnerProducts } from '@/server/catalog-cache';
import { queryConsolidatedServicesTx } from './consolidated-services-repository';
import type {
  IntegratorConsolidatedEquipmentRowDto,
  IntegratorConsolidatedPayloadDto,
  IntegratorConsolidatedTotalsDto,
} from './partner-consolidated-types';

function computeTotals(
  equipments: readonly IntegratorConsolidatedEquipmentRowDto[],
  activeServicesTotal: number,
): IntegratorConsolidatedTotalsDto {
  return equipments.reduce<IntegratorConsolidatedTotalsDto>(
    (acc, row) => ({
      onHandTotal: acc.onHandTotal + row.onHandQuantity,
      inTransitTotal: acc.inTransitTotal + row.inTransitQuantity,
      requestedTotal: acc.requestedTotal + row.requestedQuantity,
      installedTotal: acc.installedTotal + row.installedQuantity,
      activeServicesTotal,
    }),
    {
      onHandTotal: 0,
      inTransitTotal: 0,
      requestedTotal: 0,
      installedTotal: 0,
      activeServicesTotal,
    },
  );
}

export async function queryIntegratorConsolidatedTx(
  tx: TenantTransaction,
  integratorOrgId: string,
): Promise<IntegratorConsolidatedPayloadDto> {
  const [rawHardware, onHandGroups, inTransitGroups, installedGroups, openRequests, services] = await Promise.all([
    getCachedPartnerProducts({ hardwareOnly: true }, tx),
    tx.equipmentInventory.groupBy({
      by: ['productId'],
      where: { assignedOrgId: integratorOrgId, status: 'CONSIGNADO_INTEGRADOR', parentInventoryId: null },
      _count: { _all: true },
    }),
    tx.equipmentInventory.groupBy({
      by: ['productId'],
      where: { assignedOrgId: integratorOrgId, status: 'EM_TRANSITO_INTEGRADOR', parentInventoryId: null },
      _count: { _all: true },
    }),
    tx.equipmentInventory.groupBy({
      by: ['productId'],
      where: { assignedOrgId: integratorOrgId, status: 'INSTALADO', parentInventoryId: null },
      _count: { _all: true },
    }),
    tx.equipmentRequest.findMany({
      where: {
        requesterOrgId: integratorOrgId,
        status: 'PENDENTE',
        isKit: false,
        deletedAt: null,
      },
      select: { productId: true, quantity: true, _count: { select: { fulfillments: true } } },
    }),
    queryConsolidatedServicesTx(tx, { kind: 'INTEGRADOR', organizationId: integratorOrgId }),
  ]);

  const products = [...rawHardware]
    .sort((first, second) => first.code.localeCompare(second.code) || first.name.localeCompare(second.name));
  const onHandByProduct = new Map(onHandGroups.map((entry) => [entry.productId, entry._count._all]));
  const inTransitByProduct = new Map(inTransitGroups.map((entry) => [entry.productId, entry._count._all]));
  const installedByProduct = new Map(installedGroups.map((entry) => [entry.productId, entry._count._all]));
  const requestedByProduct = new Map<string, number>();
  for (const row of openRequests) {
    const pending = Math.max(0, row.quantity - row._count.fulfillments);
    if (pending > 0) requestedByProduct.set(row.productId, (requestedByProduct.get(row.productId) ?? 0) + pending);
  }

  const equipments: IntegratorConsolidatedEquipmentRowDto[] = products.map((product) => ({
    productId: product.id,
    productCode: product.code,
    productName: product.name,
    onHandQuantity: onHandByProduct.get(product.id) ?? 0,
    inTransitQuantity: inTransitByProduct.get(product.id) ?? 0,
    requestedQuantity: requestedByProduct.get(product.id) ?? 0,
    installedQuantity: installedByProduct.get(product.id) ?? 0,
  }));

  const activeServicesTotal = services.reduce((sum, row) => sum + row.activeCount, 0);
  return {
    equipments,
    services,
    totals: computeTotals(equipments, activeServicesTotal),
    fetchedAtIso: new Date().toISOString(),
  };
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import { getCachedPartnerProducts } from '@/server/catalog-cache';
import { queryConsolidatedServicesTx } from './consolidated-services-repository';
import type {
  DistributorConsolidatedEquipmentRowDto,
  DistributorConsolidatedPayloadDto,
  DistributorConsolidatedTotalsDto,
} from './partner-consolidated-types';

function sumPendingByProduct(
  rows: readonly { readonly productId: string; readonly quantity: number; readonly _count: { readonly fulfillments: number } }[],
): Map<string, number> {
  const result = new Map<string, number>();
  for (const row of rows) {
    const pending = Math.max(0, row.quantity - row._count.fulfillments);
    if (pending > 0) result.set(row.productId, (result.get(row.productId) ?? 0) + pending);
  }
  return result;
}

function computeTotals(
  equipments: readonly DistributorConsolidatedEquipmentRowDto[],
  activeServicesTotal: number,
): DistributorConsolidatedTotalsDto {
  return equipments.reduce<DistributorConsolidatedTotalsDto>(
    (acc, row) => ({
      currentStockTotal: acc.currentStockTotal + row.currentStockQuantity,
      inTransitTotal: acc.inTransitTotal + row.inTransitQuantity,
      integratorDemandTotal: acc.integratorDemandTotal + row.integratorDemandQuantity,
      requestedToSuporteTotal: acc.requestedToSuporteTotal + row.requestedToSuporteQuantity,
      shortageTotal: acc.shortageTotal + row.shortageQuantity,
      activeServicesTotal,
    }),
    {
      currentStockTotal: 0,
      inTransitTotal: 0,
      integratorDemandTotal: 0,
      requestedToSuporteTotal: 0,
      shortageTotal: 0,
      activeServicesTotal,
    },
  );
}

export async function queryDistributorConsolidatedTx(
  tx: TenantTransaction,
  distributorOrgId: string,
): Promise<DistributorConsolidatedPayloadDto> {
  const [rawHardware, readyGroups, inTransitGroups, incomingRequests, outgoingRequests, services] = await Promise.all([
    getCachedPartnerProducts({ hardwareOnly: true }, tx),
    tx.equipmentInventory.groupBy({
      by: ['productId'],
      where: { distributorOrgId, status: 'ESTOQUE_GESTOR', parentInventoryId: null },
      _count: { _all: true },
    }),
    tx.equipmentInventory.groupBy({
      by: ['productId'],
      where: { distributorOrgId, status: 'EM_TRANSITO_GESTOR', parentInventoryId: null },
      _count: { _all: true },
    }),
    tx.equipmentRequest.findMany({
      where: {
        destination: 'GESTOR_DISTRIBUIDOR',
        targetOrgId: distributorOrgId,
        status: 'PENDENTE',
        isKit: false,
        deletedAt: null,
      },
      select: { productId: true, quantity: true, _count: { select: { fulfillments: true } } },
    }),
    tx.equipmentRequest.findMany({
      where: {
        destination: 'SUPORTE_CENTRAL',
        requesterOrgId: distributorOrgId,
        status: 'PENDENTE',
        isKit: false,
        deletedAt: null,
      },
      select: { productId: true, quantity: true, _count: { select: { fulfillments: true } } },
    }),
    queryConsolidatedServicesTx(tx, { kind: 'GESTOR', managerOrgId: distributorOrgId }),
  ]);

  const products = [...rawHardware]
    .sort((first, second) => first.code.localeCompare(second.code) || first.name.localeCompare(second.name));
  const readyByProduct = new Map(readyGroups.map((entry) => [entry.productId, entry._count._all]));
  const inTransitByProduct = new Map(inTransitGroups.map((entry) => [entry.productId, entry._count._all]));
  const demandByProduct = sumPendingByProduct(incomingRequests);
  const requestedByProduct = sumPendingByProduct(outgoingRequests);

  const equipments: DistributorConsolidatedEquipmentRowDto[] = products.map((product) => {
    const currentStockQuantity = readyByProduct.get(product.id) ?? 0;
    const inTransitQuantity = inTransitByProduct.get(product.id) ?? 0;
    const integratorDemandQuantity = demandByProduct.get(product.id) ?? 0;
    const requestedToSuporteQuantity = requestedByProduct.get(product.id) ?? 0;
    const shortageQuantity = Math.max(
      0,
      integratorDemandQuantity - currentStockQuantity - inTransitQuantity - requestedToSuporteQuantity,
    );
    return {
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      currentStockQuantity,
      inTransitQuantity,
      integratorDemandQuantity,
      requestedToSuporteQuantity,
      shortageQuantity,
    };
  });

  const activeServicesTotal = services.reduce((sum, row) => sum + row.activeCount, 0);
  return {
    equipments,
    services,
    totals: computeTotals(equipments, activeServicesTotal),
    fetchedAtIso: new Date().toISOString(),
  };
}

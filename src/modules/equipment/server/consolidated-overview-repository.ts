import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryDemandConsolidationTx } from './demand-consolidation-repository';
import { queryConsolidatedServicesTx } from './consolidated-services-repository';
import type {
  ConsolidatedEquipmentRowDto,
  ConsolidatedOverviewPayloadDto,
  ConsolidatedServiceRowDto,
  ConsolidatedTotalsDto,
} from './consolidated-overview-types';

function computeTotals(
  equipments: readonly ConsolidatedEquipmentRowDto[],
  services: readonly ConsolidatedServiceRowDto[],
): ConsolidatedTotalsDto {
  let centralStockFree = 0;
  let centralStockReserved = 0;
  let demandPendingTotal = 0;
  let supplierSentTotal = 0;
  let supplierDraftTotal = 0;
  let shortageTotal = 0;

  for (const row of equipments) {
    centralStockFree += row.availableQuantity;
    centralStockReserved += row.reservedQuantity;
    demandPendingTotal += row.demandQuantity;
    supplierSentTotal += row.incomingQuantity;
    supplierDraftTotal += row.draftPoQuantity;
    shortageTotal += row.shortageQuantity;
  }

  const activeServicesTotal = services.reduce((sum, row) => sum + row.activeCount, 0);

  return {
    centralStockTotal: centralStockFree + centralStockReserved,
    centralStockFree,
    centralStockReserved,
    demandPendingTotal,
    supplierSentTotal,
    supplierDraftTotal,
    shortageTotal,
    activeServicesTotal,
  };
}

export async function queryConsolidatedOverviewTx(
  tx: TenantTransaction,
): Promise<ConsolidatedOverviewPayloadDto> {
  const [demandRows, draftPoLines, services] = await Promise.all([
    queryDemandConsolidationTx(tx),
    tx.purchaseOrderLine.findMany({
      where: { purchaseOrder: { deletedAt: null, status: 'RASCUNHO' } },
      select: { productId: true, quantity: true },
    }),
    queryConsolidatedServicesTx(tx),
  ]);

  const draftByProduct = new Map<string, number>();
  for (const line of draftPoLines) {
    draftByProduct.set(line.productId, (draftByProduct.get(line.productId) ?? 0) + line.quantity);
  }

  const equipments: ConsolidatedEquipmentRowDto[] = demandRows.map((row) => ({
    ...row,
    currentStockQuantity: row.availableQuantity + row.reservedQuantity,
    draftPoQuantity: draftByProduct.get(row.productId) ?? 0,
  }));

  return {
    equipments,
    services,
    totals: computeTotals(equipments, services),
    fetchedAtIso: new Date().toISOString(),
  };
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import { buildDemandConsolidationRows } from '../domain/demand-consolidation-rules';
import type { DemandConsolidatedRowDto, DemandTraceEntryDto } from './demand-consolidation-types';

type PendingCentralRequest = {
  readonly id: string;
  readonly requestCode: string;
  readonly productId: string;
  readonly quantity: number;
  readonly createdAt: Date;
  readonly requesterOrg: { readonly name: string; readonly isDistributor: boolean; readonly manager: { readonly name: string } | null };
  readonly consumerAccount: { readonly name: string } | null;
  readonly _count: { readonly fulfillments: number };
  readonly demandAllocations: readonly { readonly status: string }[];
  readonly originRequest: {
    readonly requestCode: string;
    readonly requesterOrg: { readonly name: string; readonly manager: { readonly name: string } | null };
    readonly consumerAccount: { readonly name: string } | null;
  } | null;
};

function resolveTraceActors(req: PendingCentralRequest) {
  const origin = req.originRequest;
  if (origin) {
    return {
      managerName: origin.requesterOrg.manager?.name ?? req.requesterOrg.name,
      integratorName: origin.requesterOrg.name,
      consumerName: origin.consumerAccount?.name ?? req.consumerAccount?.name ?? null,
      originRequestCode: origin.requestCode,
    };
  }
  return {
    managerName: req.requesterOrg.isDistributor ? req.requesterOrg.name : (req.requesterOrg.manager?.name ?? 'Direto ao Suporte'),
    integratorName: req.requesterOrg.isDistributor ? null : req.requesterOrg.name,
    consumerName: req.consumerAccount?.name ?? null,
    originRequestCode: null,
  };
}

function toTraceEntry(req: PendingCentralRequest): DemandTraceEntryDto | null {
  const pendingQuantity = Math.max(0, req.quantity - req._count.fulfillments);
  if (pendingQuantity <= 0) return null;
  const allocatedQuantity = req.demandAllocations.filter((al) => al.status === 'PREVISTA' || al.status === 'RESERVADA').length;
  return { requestId: req.id, requestCode: req.requestCode, pendingQuantity, allocatedQuantity, createdAtIso: req.createdAt.toISOString(), ...resolveTraceActors(req) };
}

function buildDemandMaps(
  centralRequests: readonly PendingCentralRequest[],
  managerForecastRows: readonly { readonly productId: string; readonly quantity: number; readonly _count: { readonly fulfillments: number } }[],
  freeStockGroups: readonly { readonly productId: string; readonly _count: { readonly _all: number } }[],
  reservedStockGroups: readonly { readonly productId: string; readonly _count: { readonly _all: number } }[],
  openPoLines: readonly { readonly productId: string; readonly quantity: number; readonly receivedQuantity: number }[],
) {
  const tracesByProduct = new Map<string, DemandTraceEntryDto[]>();
  const demandByProduct = new Map<string, number>();
  for (const req of centralRequests) {
    const trace = toTraceEntry(req);
    if (!trace) continue;
    demandByProduct.set(req.productId, (demandByProduct.get(req.productId) ?? 0) + trace.pendingQuantity);
    const current = tracesByProduct.get(req.productId) ?? [];
    current.push(trace);
    tracesByProduct.set(req.productId, current);
  }
  const forecastByProduct = new Map<string, number>();
  for (const row of managerForecastRows) {
    const pending = Math.max(0, row.quantity - row._count.fulfillments);
    if (pending > 0) forecastByProduct.set(row.productId, (forecastByProduct.get(row.productId) ?? 0) + pending);
  }
  const availableByProduct = new Map(freeStockGroups.map((group) => [group.productId, group._count._all]));
  const reservedByProduct = new Map(reservedStockGroups.map((group) => [group.productId, group._count._all]));
  const incomingByProduct = new Map<string, number>();
  for (const line of openPoLines) {
    const pending = Math.max(0, line.quantity - line.receivedQuantity);
    if (pending > 0) incomingByProduct.set(line.productId, (incomingByProduct.get(line.productId) ?? 0) + pending);
  }
  return { tracesByProduct, demandByProduct, forecastByProduct, availableByProduct, reservedByProduct, incomingByProduct };
}

export async function queryDemandConsolidationTx(tx: TenantTransaction): Promise<DemandConsolidatedRowDto[]> {
  const [products, centralRequests, managerForecastRows, freeStockGroups, reservedStockGroups, openPoLines] = await Promise.all([
    tx.product.findMany({
      where: { deletedAt: null, active: true, isHardware: true }, orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true, companyLinks: { where: { validTo: null }, orderBy: { validFrom: 'desc' }, take: 1, select: { company: { select: { id: true, name: true } } } } },
    }),
    tx.equipmentRequest.findMany({
      where: { destination: 'SUPORTE_CENTRAL', status: 'PENDENTE', isKit: false, deletedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true, requestCode: true, productId: true, quantity: true, createdAt: true,
        requesterOrg: { select: { name: true, isDistributor: true, manager: { select: { name: true } } } },
        consumerAccount: { select: { name: true } }, _count: { select: { fulfillments: true } },
        demandAllocations: { where: { status: { in: ['PREVISTA', 'RESERVADA'] } }, select: { status: true } },
        originRequest: { select: { requestCode: true, requesterOrg: { select: { name: true, manager: { select: { name: true } } } }, consumerAccount: { select: { name: true } } } },
      },
    }),
    tx.equipmentRequest.findMany({
      where: { destination: 'GESTOR_DISTRIBUIDOR', status: 'PENDENTE', isKit: false, deletedAt: null },
      select: { productId: true, quantity: true, _count: { select: { fulfillments: true } } },
    }),
    tx.equipmentInventory.groupBy({ by: ['productId'], where: { status: 'EM_ESTOQUE', parentInventoryId: null, demandAllocation: { is: null } }, _count: { _all: true } }),
    tx.equipmentInventory.groupBy({ by: ['productId'], where: { status: 'EM_ESTOQUE', parentInventoryId: null, demandAllocation: { is: { status: 'RESERVADA' } } }, _count: { _all: true } }),
    tx.purchaseOrderLine.findMany({ where: { purchaseOrder: { deletedAt: null, status: { in: ['ENVIADO', 'RECEBIMENTO_PARCIAL'] } } }, select: { productId: true, quantity: true, receivedQuantity: true } }),
  ]);

  const maps = buildDemandMaps(centralRequests, managerForecastRows, freeStockGroups, reservedStockGroups, openPoLines);
  const consolidated = buildDemandConsolidationRows(products.map((prod) => ({
    productId: prod.id, productCode: prod.code, productName: prod.name,
    supplierId: prod.companyLinks[0]?.company.id ?? null, supplierName: prod.companyLinks[0]?.company.name ?? null,
    demandQuantity: maps.demandByProduct.get(prod.id) ?? 0, reservedQuantity: maps.reservedByProduct.get(prod.id) ?? 0,
    availableQuantity: maps.availableByProduct.get(prod.id) ?? 0, incomingQuantity: maps.incomingByProduct.get(prod.id) ?? 0,
    managerForecastQuantity: maps.forecastByProduct.get(prod.id) ?? 0,
  })));
  return consolidated.map((row) => ({ ...row, traces: maps.tracesByProduct.get(row.productId) ?? [] }));
}

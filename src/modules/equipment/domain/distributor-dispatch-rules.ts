export interface DispatchableRequest {
  readonly id: string;
  readonly status: string;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly product: { readonly id: string; readonly code?: string; readonly name?: string };
  readonly requesterOrg?: { readonly id: string; readonly name: string; readonly isDistributor?: boolean };
  readonly _count?: { readonly fulfillments: number };
}

export interface CentralStockUnit {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: string;
  readonly parentInventoryId?: string | null;
  readonly product: { readonly id: string };
  readonly demandAllocation?: { readonly status: string; readonly equipmentRequestId: string } | null;
}

export type PendingDistributorOrder<TReq extends DispatchableRequest, TStock extends CentralStockUnit> = {
  readonly request: TReq;
  readonly remaining: number;
  readonly availableStock: readonly TStock[];
  readonly suggestedSerials: readonly string[];
  readonly reservedForThisOrderCount: number;
  readonly reservedForOtherOrdersCount: number;
};

export type DistributorDispatchGroup<TReq extends DispatchableRequest, TStock extends CentralStockUnit> = {
  readonly distributorId: string;
  readonly distributorName: string;
  readonly orders: readonly PendingDistributorOrder<TReq, TStock>[];
  readonly totalUnits: number;
};

export const isDirectIntegratorRequest = (request: DispatchableRequest): boolean => !request.requesterOrg?.isDistributor;
const isReservedFor = (unit: CentralStockUnit, reqId: string) => unit.demandAllocation?.status === 'RESERVADA' && unit.demandAllocation.equipmentRequestId === reqId;
const isReservedElsewhere = (unit: CentralStockUnit, reqId: string) => unit.demandAllocation?.status === 'RESERVADA' && unit.demandAllocation.equipmentRequestId !== reqId;

/** Agrupa pedidos pendentes de distribuidores priorizando S/Ns reservados para o próprio pedido. */
export function groupPendingDistributorRequests<TReq extends DispatchableRequest, TStock extends CentralStockUnit>(
  requests: readonly TReq[],
  inventory: readonly TStock[],
): readonly DistributorDispatchGroup<TReq, TStock>[] {
  const centralStock = inventory.filter((unit) => unit.status === 'EM_ESTOQUE' && !unit.parentInventoryId);
  const claimed = new Set<string>();
  const groupMap = new Map<string, { distributorName: string; orders: PendingDistributorOrder<TReq, TStock>[]; totalUnits: number }>();
  for (const req of requests) {
    if (req.status !== 'PENDENTE' || !req.requesterOrg?.isDistributor || req.isKit) continue;
    const remaining = Math.max(0, req.quantity - (req._count?.fulfillments ?? 0));
    if (remaining === 0) continue;
    const productStock = centralStock.filter((unit) => unit.product.id === req.product.id);
    const availableStock = productStock.filter((unit) => !isReservedElsewhere(unit, req.id)).sort((left, right) => Number(isReservedFor(right, req.id)) - Number(isReservedFor(left, req.id)));
    const reservedForThisOrderCount = availableStock.filter((unit) => isReservedFor(unit, req.id)).length;
    const reservedForOtherOrdersCount = productStock.length - availableStock.length;
    const suggestedSerials = availableStock.filter((unit) => !claimed.has(unit.serialNumber)).slice(0, remaining).map((unit) => unit.serialNumber);
    for (const serial of suggestedSerials) claimed.add(serial);
    const bucket = groupMap.get(req.requesterOrg.id) ?? { distributorName: req.requesterOrg.name, orders: [], totalUnits: 0 };
    bucket.orders.push({ request: req, remaining, availableStock, suggestedSerials, reservedForThisOrderCount, reservedForOtherOrdersCount });
    bucket.totalUnits += remaining;
    groupMap.set(req.requesterOrg.id, bucket);
  }
  return Array.from(groupMap.entries()).map(([distributorId, bucket]) => ({ distributorId, ...bucket })).sort((left, right) => left.distributorName.localeCompare(right.distributorName, 'pt-BR'));
}

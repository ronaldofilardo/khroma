export interface DispatchableRequest {
  readonly id: string;
  readonly status: string;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly product: { readonly id: string };
  readonly requesterOrg?: { readonly id: string; readonly name: string; readonly isDistributor?: boolean };
  readonly _count?: { readonly fulfillments: number };
}

export interface CentralStockUnit {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: string;
  readonly parentInventoryId?: string | null;
  readonly product: { readonly id: string };
}

export type PendingDistributorOrder<TReq extends DispatchableRequest, TStock extends CentralStockUnit> = {
  readonly request: TReq;
  readonly remaining: number;
  readonly availableStock: readonly TStock[];
  readonly suggestedSerials: readonly string[];
};

export type DistributorDispatchGroup<TReq extends DispatchableRequest, TStock extends CentralStockUnit> = {
  readonly distributorId: string;
  readonly distributorName: string;
  readonly orders: readonly PendingDistributorOrder<TReq, TStock>[];
  readonly totalUnits: number;
};

/** Indica se a solicitação partiu de integrador direto (fora da aba de distribuidores). */
export function isDirectIntegratorRequest(request: DispatchableRequest): boolean {
  return !request.requesterOrg?.isDistributor;
}

/** Agrupa pedidos pendentes de distribuidores e puxa os S/Ns disponíveis no estoque central. */
export function groupPendingDistributorRequests<TReq extends DispatchableRequest, TStock extends CentralStockUnit>(
  requests: readonly TReq[],
  inventory: readonly TStock[],
): readonly DistributorDispatchGroup<TReq, TStock>[] {
  const centralStock = inventory.filter((unit) => unit.status === 'EM_ESTOQUE' && !unit.parentInventoryId);
  const claimedSerials = new Set<string>();
  const groupMap = new Map<string, { distributorName: string; orders: PendingDistributorOrder<TReq, TStock>[]; totalUnits: number }>();
  for (const req of requests) {
    if (req.status !== 'PENDENTE' || !req.requesterOrg?.isDistributor || req.isKit) continue;
    const remaining = Math.max(0, req.quantity - (req._count?.fulfillments ?? 0));
    if (remaining === 0) continue;
    const availableStock = centralStock.filter((unit) => unit.product.id === req.product.id);
    const suggestedSerials = availableStock.filter((unit) => !claimedSerials.has(unit.serialNumber)).slice(0, remaining).map((unit) => unit.serialNumber);
    for (const serial of suggestedSerials) claimedSerials.add(serial);
    const bucket = groupMap.get(req.requesterOrg.id) ?? { distributorName: req.requesterOrg.name, orders: [], totalUnits: 0 };
    bucket.orders.push({ request: req, remaining, availableStock, suggestedSerials });
    bucket.totalUnits += remaining;
    groupMap.set(req.requesterOrg.id, bucket);
  }
  return Array.from(groupMap.entries()).map(([distributorId, bucket]) => ({ distributorId, ...bucket })).sort((left, right) => left.distributorName.localeCompare(right.distributorName, 'pt-BR'));
}

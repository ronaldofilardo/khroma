type DistributorOptionInput = { readonly id: string; readonly name: string };

type DistributorRequestSnapshot = {
  readonly status: string;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly requesterOrg?: { readonly id: string; readonly isDistributor?: boolean } | null;
  readonly _count?: { readonly fulfillments: number };
};

type DistributorInventorySnapshot = {
  readonly status: string;
  readonly parentInventoryId?: string | null;
  readonly distributorOrg?: { readonly id: string } | null;
};

export type EnrichedDistributorOption = {
  readonly id: string;
  readonly name: string;
  readonly pendingOrdersCount: number;
  readonly pendingUnitsCount: number;
  readonly heldStockCount: number;
};

function buildPendingMap(requests: readonly DistributorRequestSnapshot[]) {
  const pendingMap = new Map<string, { orders: number; units: number }>();
  for (const req of requests) {
    if (req.status !== 'PENDENTE' || !req.requesterOrg?.isDistributor || req.isKit) continue;
    const remaining = Math.max(0, req.quantity - (req._count?.fulfillments ?? 0));
    if (remaining === 0) continue;
    const prev = pendingMap.get(req.requesterOrg.id) ?? { orders: 0, units: 0 };
    pendingMap.set(req.requesterOrg.id, { orders: prev.orders + 1, units: prev.units + remaining });
  }
  return pendingMap;
}

function buildHeldStockMap(inventory: readonly DistributorInventorySnapshot[]) {
  const stockMap = new Map<string, number>();
  for (const unit of inventory) {
    const distId = unit.distributorOrg?.id;
    const isHeld = unit.status === 'ESTOQUE_GESTOR' || unit.status === 'EM_TRANSITO_GESTOR';
    if (distId && !unit.parentInventoryId && isHeld) stockMap.set(distId, (stockMap.get(distId) ?? 0) + 1);
  }
  return stockMap;
}

/** Agrega pendências e estoque em posse por gestor distribuidor e ordena por maior demanda. */
export function buildEnrichedDistributorOptions(
  distributors: readonly DistributorOptionInput[],
  requests: readonly DistributorRequestSnapshot[],
  inventory: readonly DistributorInventorySnapshot[],
  heldStockByDistributor?: Readonly<Record<string, number>>,
): EnrichedDistributorOption[] {
  const pendingMap = buildPendingMap(requests);
  const stockMap = heldStockByDistributor ? null : buildHeldStockMap(inventory);
  return distributors
    .map((dist) => {
      const pending = pendingMap.get(dist.id) ?? { orders: 0, units: 0 };
      const heldStockCount = heldStockByDistributor ? (heldStockByDistributor[dist.id] ?? 0) : (stockMap?.get(dist.id) ?? 0);
      return { id: dist.id, name: dist.name, pendingOrdersCount: pending.orders, pendingUnitsCount: pending.units, heldStockCount };
    })
    .sort((left, right) => right.pendingOrdersCount - left.pendingOrdersCount || left.name.localeCompare(right.name, 'pt-BR'));
}

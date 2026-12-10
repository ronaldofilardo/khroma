export interface ShortageRequest {
  readonly id: string;
  readonly status: string;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly createdAt: Date | string;
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly requesterOrg?: { readonly id: string; readonly name: string };
  readonly _count?: { readonly fulfillments: number };
}

export interface LocalStockUnit {
  readonly status: string;
  readonly parentInventoryId?: string | null;
  readonly product: { readonly id?: string; readonly code: string };
}

export type MissingEscalationOrder<TReq extends ShortageRequest> = {
  readonly request: TReq;
  readonly remaining: number;
  readonly missingQuantity: number;
};

export type MissingEscalationSummary<TReq extends ShortageRequest> = {
  readonly byRequestId: Readonly<Record<string, number>>;
  readonly missingOrders: readonly MissingEscalationOrder<TReq>[];
  readonly totalMissingUnits: number;
};

const COVERED_STOCK_STATUSES = new Set(['ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR']);

/** Calcula falta por pedido em ordem FIFO consumindo estoque local e cargas já em trânsito ao gestor. */
export function calculateMissingEscalations<TReq extends ShortageRequest>(
  pendingRequests: readonly TReq[],
  readyStock: readonly LocalStockUnit[],
): MissingEscalationSummary<TReq> {
  const stockByKey = new Map<string, number>();
  for (const unit of readyStock) {
    if (!COVERED_STOCK_STATUSES.has(unit.status) || unit.parentInventoryId) continue;
    const key = unit.product.id || unit.product.code;
    stockByKey.set(key, (stockByKey.get(key) ?? 0) + 1);
  }
  const fifoRequests = pendingRequests
    .filter((req) => req.status === 'PENDENTE' && !req.isKit)
    .slice()
    .sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());

  const byRequestId: Record<string, number> = {};
  const missingOrders: MissingEscalationOrder<TReq>[] = [];
  let totalMissingUnits = 0;

  for (const req of fifoRequests) {
    const remaining = Math.max(0, req.quantity - (req._count?.fulfillments ?? 0));
    if (remaining === 0) continue;
    const key = stockByKey.has(req.product.id) ? req.product.id : req.product.code;
    const localAvailable = stockByKey.get(key) ?? 0;
    const covered = Math.min(remaining, localAvailable);
    const missingQuantity = remaining - covered;
    stockByKey.set(key, localAvailable - covered);
    if (missingQuantity > 0) {
      byRequestId[req.id] = missingQuantity;
      missingOrders.push({ request: req, remaining, missingQuantity });
      totalMissingUnits += missingQuantity;
    }
  }
  return { byRequestId, missingOrders, totalMissingUnits };
}

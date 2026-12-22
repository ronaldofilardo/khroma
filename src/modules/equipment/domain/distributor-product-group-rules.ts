import type {
  CentralStockUnit,
  DispatchableRequest,
  PendingDistributorOrder,
} from './distributor-dispatch-rules';

export type ProductDispatchCluster<TReq extends DispatchableRequest, TStock extends CentralStockUnit> = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly totalRemaining: number;
  readonly totalReservedForCluster: number;
  readonly reservedElsewhereCount: number;
  readonly availablePool: readonly TStock[];
  readonly orders: readonly PendingDistributorOrder<TReq, TStock>[];
};

/** Agrupa pedidos pendentes de um mesmo distribuidor por produto para reduzir poluição visual. */
export function groupDistributorOrdersByProduct<
  TReq extends DispatchableRequest,
  TStock extends CentralStockUnit,
>(
  orders: readonly PendingDistributorOrder<TReq, TStock>[],
): ProductDispatchCluster<TReq, TStock>[] {
  const clusters = new Map<string, {
    productId: string;
    productCode: string;
    productName: string;
    totalRemaining: number;
    totalReservedForCluster: number;
    reservedElsewhereCount: number;
    stockById: Map<string, TStock>;
    orders: PendingDistributorOrder<TReq, TStock>[];
  }>();

  for (const order of orders) {
    const productId = order.request.product.id;
    const existing = clusters.get(productId) ?? {
      productId,
      productCode: order.request.product.code ?? '',
      productName: order.request.product.name ?? productId,
      totalRemaining: 0,
      totalReservedForCluster: 0,
      reservedElsewhereCount: 0,
      stockById: new Map<string, TStock>(),
      orders: [],
    };
    existing.totalRemaining += order.remaining;
    existing.totalReservedForCluster += order.reservedForThisOrderCount;
    existing.reservedElsewhereCount = Math.max(existing.reservedElsewhereCount, order.reservedForOtherOrdersCount);
    for (const unit of order.availableStock) existing.stockById.set(unit.id, unit);
    existing.orders.push(order);
    clusters.set(productId, existing);
  }

  return Array.from(clusters.values())
    .map(({ stockById, ...cluster }) => ({ ...cluster, availablePool: Array.from(stockById.values()) }))
    .sort((left, right) => left.productName.localeCompare(right.productName, 'pt-BR'));
}

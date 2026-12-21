export type KitShortageLine = {
  readonly productId: string; readonly productCode: string; readonly productName: string;
  readonly required: number; readonly inStock: number; readonly inTransit: number; readonly missing: number;
};

export type KitStockBreakdown = {
  readonly remainingKits: number; readonly parent: KitShortageLine; readonly cameras: KitShortageLine | null;
  readonly canAssembleAtLeastOne: boolean; readonly hasShortage: boolean;
};

type StockUnitLike = {
  readonly status: string;
  readonly parentInventoryId?: string | null;
  readonly product: { readonly id?: string; readonly code: string };
};

type KitProductLike = { readonly id: string; readonly code: string; readonly name: string };
type KitRequestLike = {
  readonly quantity: number;
  readonly kitCamerasCount?: number | null;
  readonly product: KitProductLike;
  readonly kitCameraProduct?: KitProductLike | null;
  readonly _count?: { readonly fulfillments: number };
};

function countUnits(stock: readonly StockUnitLike[], status: string, prod: KitProductLike): number {
  return stock.filter(
    (unit) => unit.status === status && !unit.parentInventoryId && (unit.product.id === prod.id || unit.product.code === prod.code),
  ).length;
}

function buildLine(prod: KitProductLike, required: number, readyStock: readonly StockUnitLike[], inTransitStock: readonly StockUnitLike[]): KitShortageLine {
  const inStock = countUnits(readyStock, 'ESTOQUE_GESTOR', prod);
  const inTransit = countUnits(inTransitStock, 'EM_TRANSITO_GESTOR', prod);
  return {
    productId: prod.id,
    productCode: prod.code,
    productName: prod.name,
    required,
    inStock,
    inTransit,
    missing: Math.max(0, required - inStock - inTransit),
  };
}

export function calculateKitStockBreakdown(
  request: KitRequestLike,
  readyStock: readonly StockUnitLike[],
  inTransitStock: readonly StockUnitLike[] = [],
): KitStockBreakdown {
  const remainingKits = Math.max(0, request.quantity - (request._count?.fulfillments ?? 0));
  const parent = buildLine(request.product, remainingKits, readyStock, inTransitStock);
  const camProd = request.kitCameraProduct;
  const camCount = request.kitCamerasCount ?? 0;
  const cameras = camProd && camCount > 0 ? buildLine(camProd, remainingKits * camCount, readyStock, inTransitStock) : null;
  const canAssembleAtLeastOne = remainingKits > 0 && parent.inStock >= 1 && (!cameras || cameras.inStock >= camCount);
  const hasShortage = parent.missing > 0 || (cameras?.missing ?? 0) > 0;
  return { remainingKits, parent, cameras, canAssembleAtLeastOne, hasShortage };
}

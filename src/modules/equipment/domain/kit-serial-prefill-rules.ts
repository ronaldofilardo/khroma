type ProductRef = { readonly id: string; readonly code: string };
type StockUnitLike = {
  readonly serialNumber: string;
  readonly parentInventoryId?: string | null;
  readonly product: { readonly id?: string; readonly code: string };
};
type KitTargetLike = {
  readonly product: ProductRef;
  readonly kitCameraProduct?: ProductRef | null;
  readonly kitCamerasCount?: number | null;
};

export type KitSerialPrefill = {
  readonly isWaitingSync: boolean;
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
};

const matchesProduct = (unit: StockUnitLike, prod: ProductRef) =>
  unit.product.id === prod.id || unit.product.code === prod.code;

export function resolveKitSerialPrefill(
  kitTarget: KitTargetLike,
  readyStock: readonly StockUnitLike[],
  initialSerials?: readonly string[],
): KitSerialPrefill {
  const candidates = initialSerials ?? [];
  const readySerialSet = new Set(readyStock.map((unit) => unit.serialNumber));
  const isWaitingSync = candidates.length > 0 && candidates.some((serial) => !readySerialSet.has(serial));
  if (candidates.length === 0 || isWaitingSync) {
    return { isWaitingSync, parentSerial: '', componentSerials: [] };
  }
  const initialSet = new Set(candidates);
  const parentMatch = readyStock.find(
    (unit) => !unit.parentInventoryId && initialSet.has(unit.serialNumber) && matchesProduct(unit, kitTarget.product),
  );
  const camProd = kitTarget.kitCameraProduct;
  const camLimit = kitTarget.kitCamerasCount ?? 0;
  const componentSerials = camProd && camLimit > 0
    ? readyStock
        .filter((unit) => !unit.parentInventoryId && unit.serialNumber !== parentMatch?.serialNumber && initialSet.has(unit.serialNumber) && matchesProduct(unit, camProd))
        .slice(0, camLimit)
        .map((unit) => unit.serialNumber)
    : [];
  return { isWaitingSync: false, parentSerial: parentMatch?.serialNumber ?? '', componentSerials };
}

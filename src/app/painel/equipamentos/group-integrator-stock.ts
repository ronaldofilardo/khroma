import type { EquipmentItemDto } from './types';

export type IntegratorStockEntry = {
  readonly equipment: EquipmentItemDto;
  readonly activeRequestCode: string | null;
};

export type IntegratorStockGroup = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly totalCount: number;
  readonly entries: readonly IntegratorStockEntry[];
};

export function groupIntegratorStock(
  entries: readonly IntegratorStockEntry[],
): IntegratorStockGroup[] {
  const grouped = new Map<string, IntegratorStockEntry[]>();

  for (const entry of entries) {
    const key = entry.equipment.product.id ?? entry.equipment.product.code;
    const bucket = grouped.get(key) ?? [];
    bucket.push(entry);
    grouped.set(key, bucket);
  }

  return Array.from(grouped.entries()).map(([productId, list]) => ({
    productId,
    productCode: list[0]?.equipment.product.code ?? '',
    productName: list[0]?.equipment.product.name ?? '',
    totalCount: list.length,
    entries: list,
  }));
}

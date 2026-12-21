import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

export type StockSerialRecord = {
  readonly serialNumber: string;
  readonly batchCode?: string | null;
  readonly bundleComponentSerials?: readonly string[];
};

export type AvailableStockOption = {
  readonly product: ProductOptionDto;
  readonly remainingSerials: readonly StockSerialRecord[];
  readonly remainingCount: number;
};

/**
 * Calcula estoque local restante para cada membro do kit,
 * descontando seriais e unidades reservadas nos demais campos.
 */
export function getAvailableCatalogOptionsForMember(
  products: readonly ProductOptionDto[],
  allMembers: readonly KitEquipmentDraft[],
  memberIndex: number,
): {
  readonly inStock: readonly AvailableStockOption[];
  readonly outOfStock: readonly ProductOptionDto[];
} {
  const usedSerials = new Set<string>();
  const unassignedByProduct = new Map<string, number>();

  allMembers.forEach((member, idx) => {
    if (idx === memberIndex || member.kind !== 'catalog') return;
    const serial = member.serialNumber.trim();
    if (serial.length > 0) {
      usedSerials.add(serial);
    } else if (member.productId.length > 0) {
      unassignedByProduct.set(member.productId, (unassignedByProduct.get(member.productId) ?? 0) + 1);
    }
  });

  const inStock: AvailableStockOption[] = [];
  const outOfStock: ProductOptionDto[] = [];

  for (const product of products) {
    if (!product.isHardware) continue;
    const remainingSerials = (product.availableSerials ?? []).filter(
      (record) => !usedSerials.has(record.serialNumber),
    );
    const reserved = unassignedByProduct.get(product.id) ?? 0;
    const remainingCount = Math.max(0, remainingSerials.length - reserved);

    if (remainingCount > 0) {
      inStock.push({ product, remainingSerials, remainingCount });
    } else {
      outOfStock.push(product);
    }
  }

  return { inStock, outOfStock };
}

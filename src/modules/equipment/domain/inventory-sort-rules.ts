import type { GroupableInventoryEntry } from './inventory-grouping-rules';

export type InventorySortColumn =
  | 'serialNumber' | 'batch' | 'status' | 'distributor' | 'integrator' | 'consumer' | 'comodato';

export function sortInventoryEntries<T extends GroupableInventoryEntry>(
  entries: readonly T[],
  column: InventorySortColumn,
  direction: 'asc' | 'desc',
): T[] {
  const factor = direction === 'asc' ? 1 : -1;
  const resolveKey = (entry: T): string | number => ({
    serialNumber: entry.serialNumber,
    batch: entry.batch?.code ?? '',
    status: entry.status,
    distributor: entry.distributorOrg?.name ?? '',
    integrator: entry.assignedOrg?.name ?? '',
    consumer: entry.currentConsumerAccount?.name ?? '',
    comodato: entry.comodatoMonthsElapsed,
  }[column]);

  return [...entries].sort((left, right) => {
    const leftVal = resolveKey(left);
    const rightVal = resolveKey(right);
    if (typeof leftVal === 'number' && typeof rightVal === 'number') return (leftVal - rightVal) * factor;
    return String(leftVal).localeCompare(String(rightVal), 'pt-BR') * factor;
  });
}

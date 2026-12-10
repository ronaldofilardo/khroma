export type SortDirection = 'asc' | 'desc';
export type BatchSortColumn =
  | 'code' | 'supplierInvoiceNumber' | 'status' | 'supplier' | 'central' | 'distributed' | 'receivedAt';
export type BatchStatusFilter = 'ALL' | 'OPEN' | 'COMPLETED';

export type QueryableBatch = {
  readonly code: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly status: string;
  readonly expectedQuantity: number;
  readonly receivedAt: Date | string;
  readonly supplier: { readonly name: string };
  readonly product?: { readonly code: string; readonly name: string } | null;
  readonly inventories: readonly { readonly status: string; readonly serialNumber: string }[];
};

export function isBatchOpenForSerials(batch: QueryableBatch): boolean {
  return batch.status !== 'CONCLUIDO' && batch.status !== 'CANCELADO' && batch.inventories.length < batch.expectedQuantity;
}

function matchesBatchStatus(batch: QueryableBatch, statusFilter: BatchStatusFilter): boolean {
  if (statusFilter === 'ALL') return true;
  const open = isBatchOpenForSerials(batch);
  return statusFilter === 'OPEN' ? open : batch.status === 'CONCLUIDO' || !open;
}

function matchesBatchSearch(batch: QueryableBatch, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const fields = [batch.code, batch.supplierInvoiceNumber, batch.supplier.name, batch.product?.code, batch.product?.name];
  if (fields.some((val) => Boolean(val && val.toLowerCase().includes(needle)))) return true;
  return batch.inventories.some((inv) => inv.serialNumber.toLowerCase().includes(needle));
}

function resolveBatchSortKey(batch: QueryableBatch, column: BatchSortColumn): string | number {
  const central = batch.inventories.filter((inv) => inv.status === 'EM_ESTOQUE').length;
  const keyMap: Record<BatchSortColumn, string | number> = {
    code: batch.code, supplierInvoiceNumber: batch.supplierInvoiceNumber ?? '', status: batch.status,
    supplier: batch.supplier.name, central, distributed: batch.inventories.length - central,
    receivedAt: new Date(batch.receivedAt).getTime(),
  };
  return keyMap[column];
}

export function filterAndSortBatches<T extends QueryableBatch>(
  batches: readonly T[],
  options: {
    readonly searchQuery: string;
    readonly statusFilter: BatchStatusFilter;
    readonly sortColumn: BatchSortColumn;
    readonly sortDirection: SortDirection;
  },
): T[] {
  const filtered = batches.filter((batch) => matchesBatchStatus(batch, options.statusFilter) && matchesBatchSearch(batch, options.searchQuery));
  const factor = options.sortDirection === 'asc' ? 1 : -1;
  return [...filtered].sort((left, right) => {
    const leftVal = resolveBatchSortKey(left, options.sortColumn);
    const rightVal = resolveBatchSortKey(right, options.sortColumn);
    if (typeof leftVal === 'number' && typeof rightVal === 'number') return (leftVal - rightVal) * factor;
    return String(leftVal).localeCompare(String(rightVal), 'pt-BR') * factor;
  });
}

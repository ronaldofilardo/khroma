export type DemandConsolidationInput = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly supplierId: string | null;
  readonly supplierName: string | null;
  readonly demandQuantity: number;
  readonly reservedQuantity?: number;
  readonly availableQuantity: number;
  readonly incomingQuantity: number;
  readonly managerForecastQuantity: number;
};

export type DemandConsolidationRow = DemandConsolidationInput & {
  readonly reservedQuantity: number;
  readonly shortageQuantity: number;
};

export type SupplierPrebuildGroup = {
  readonly supplierId: string | null;
  readonly supplierName: string;
  readonly lines: readonly DemandConsolidationRow[];
};

export function computeShortageQuantity(
  demandQuantity: number,
  availableQuantity: number,
  incomingQuantity: number,
  reservedQuantity = 0,
): number {
  return Math.max(0, demandQuantity - reservedQuantity - availableQuantity - incomingQuantity);
}

export function buildDemandConsolidationRows(
  entries: readonly DemandConsolidationInput[],
): DemandConsolidationRow[] {
  return entries.map((entry) => {
    const reservedQuantity = entry.reservedQuantity ?? 0;
    return {
      ...entry,
      reservedQuantity,
      shortageQuantity: computeShortageQuantity(
        entry.demandQuantity,
        entry.availableQuantity,
        entry.incomingQuantity,
        reservedQuantity,
      ),
    };
  });
}

export function groupShortagesBySupplier(
  rows: readonly DemandConsolidationRow[],
): SupplierPrebuildGroup[] {
  const groups = new Map<string, { supplierId: string | null; supplierName: string; lines: DemandConsolidationRow[] }>();
  for (const row of rows) {
    if (row.shortageQuantity <= 0) continue;
    const key = row.supplierId ?? 'UNASSIGNED';
    const existing = groups.get(key) ?? { supplierId: row.supplierId, supplierName: row.supplierName ?? 'Sem fornecedor vinculado', lines: [] };
    existing.lines.push(row);
    groups.set(key, existing);
  }
  return [...groups.values()];
}

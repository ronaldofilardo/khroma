export type InventoryKpiBucket =
  | 'ALL' | 'CENTRAL' | 'IN_TRANSIT' | 'DISTRIBUTOR' | 'INTEGRATOR' | 'FIELD' | 'COMODATO_ALERT';

export type InventorySummaryTarget = {
  readonly status: string;
  readonly comodatoMonthsTotal: number;
  readonly comodatoMonthsElapsed: number;
};

export type InventorySummaryCounts = {
  readonly total: number;
  readonly central: number;
  readonly inTransit: number;
  readonly distributor: number;
  readonly integrator: number;
  readonly field: number;
  readonly comodatoAlert: number;
};

export function isComodatoAlert(entry: InventorySummaryTarget): boolean {
  return entry.comodatoMonthsTotal > 0 && entry.comodatoMonthsElapsed >= entry.comodatoMonthsTotal - 1;
}

export function matchesInventoryKpiBucket(entry: InventorySummaryTarget, bucket: InventoryKpiBucket): boolean {
  const matchers: Record<InventoryKpiBucket, () => boolean> = {
    ALL: () => true,
    CENTRAL: () => entry.status === 'EM_ESTOQUE',
    IN_TRANSIT: () => entry.status === 'EM_TRANSITO_GESTOR' || entry.status === 'EM_TRANSITO_INTEGRADOR',
    DISTRIBUTOR: () => entry.status === 'ESTOQUE_GESTOR',
    INTEGRATOR: () => entry.status === 'CONSIGNADO_INTEGRADOR',
    FIELD: () => entry.status === 'INSTALADO',
    COMODATO_ALERT: () => isComodatoAlert(entry),
  };
  return matchers[bucket]();
}

export function computeInventorySummary(entries: readonly InventorySummaryTarget[]): InventorySummaryCounts {
  return {
    total: entries.length,
    central: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'CENTRAL')).length,
    inTransit: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'IN_TRANSIT')).length,
    distributor: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'DISTRIBUTOR')).length,
    integrator: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'INTEGRATOR')).length,
    field: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'FIELD')).length,
    comodatoAlert: entries.filter((entry) => matchesInventoryKpiBucket(entry, 'COMODATO_ALERT')).length,
  };
}

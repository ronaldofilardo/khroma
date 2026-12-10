export type InventoryViewMode = 'CUSTODY' | 'BATCH' | 'FLAT';

export type GroupableInventoryEntry = {
  readonly serialNumber: string;
  readonly status: string;
  readonly comodatoMonthsElapsed: number;
  readonly comodatoMonthsTotal: number;
  readonly batch?: { readonly code: string; readonly supplierInvoiceNumber?: string | null } | null;
  readonly distributorOrg?: { readonly name: string } | null;
  readonly assignedOrg?: { readonly name: string } | null;
  readonly currentConsumerAccount?: { readonly name: string } | null;
};

export type InventoryGroup<T> = {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  readonly entries: readonly T[];
};

const CUSTODY_STAGE_MAP: Record<string, { key: string; title: string }> = {
  EM_ESTOQUE: { key: 'CENTRAL', title: 'Estoque Central Khroma' },
  EM_TRANSITO_GESTOR: { key: 'TRANSIT', title: 'Em Trânsito' },
  EM_TRANSITO_INTEGRADOR: { key: 'TRANSIT', title: 'Em Trânsito' },
  ESTOQUE_GESTOR: { key: 'DISTRIBUTOR', title: 'Com Distribuidores' },
  CONSIGNADO_INTEGRADOR: { key: 'INTEGRATOR', title: 'Com Integradores' },
  INSTALADO: { key: 'FIELD', title: 'Instalados em Consumidores' },
};

export function groupInventoryByCustody<T extends GroupableInventoryEntry>(entries: readonly T[]): InventoryGroup<T>[] {
  const order = ['CENTRAL', 'TRANSIT', 'DISTRIBUTOR', 'INTEGRATOR', 'FIELD', 'OTHER'];
  const buckets = new Map<string, { title: string; entries: T[] }>();
  for (const entry of entries) {
    const stage = CUSTODY_STAGE_MAP[entry.status] ?? { key: 'OTHER', title: 'RMA / Baixados' };
    const bucket = buckets.get(stage.key) ?? { title: stage.title, entries: [] };
    bucket.entries.push(entry);
    buckets.set(stage.key, bucket);
  }
  return order.flatMap((key) => {
    const bucket = buckets.get(key);
    return bucket ? [{ key, title: bucket.title, subtitle: `${bucket.entries.length} unidade(s)`, entries: bucket.entries }] : [];
  });
}

export function groupInventoryByBatch<T extends GroupableInventoryEntry>(entries: readonly T[]): InventoryGroup<T>[] {
  const buckets = new Map<string, { invoice: string | null; entries: T[] }>();
  for (const entry of entries) {
    const code = entry.batch?.code ?? 'Sem lote';
    const bucket = buckets.get(code) ?? { invoice: entry.batch?.supplierInvoiceNumber ?? null, entries: [] };
    bucket.entries.push(entry);
    buckets.set(code, bucket);
  }
  return Array.from(buckets.entries()).map(([code, bucket]) => {
    const centralCount = bucket.entries.filter((entry) => entry.status === 'EM_ESTOQUE').length;
    const invoiceLabel = bucket.invoice ? ` · NF ${bucket.invoice}` : '';
    return { key: code, title: `${code}${invoiceLabel}`, subtitle: `${centralCount} central · ${bucket.entries.length - centralCount} em campo/trânsito`, entries: bucket.entries };
  });
}

export type EscalatedKitStatusRow = {
  readonly status: string;
  readonly fulfillments?: readonly {
    readonly inventory: { readonly serialNumber?: string; readonly status: string };
  }[];
};

export function hasPendingKitEscalation(rows?: readonly EscalatedKitStatusRow[]): boolean {
  if (!rows || rows.length === 0) return false;
  return rows.some((row) => {
    if (row.status === 'RECUSADO' || row.status === 'CANCELADO') return false;
    if (row.status === 'PENDENTE') return true;
    return Boolean(row.fulfillments?.some((fulf) => fulf.inventory.status === 'EM_TRANSITO_GESTOR'));
  });
}

export function collectKitReceivedSerials(rows?: readonly EscalatedKitStatusRow[]): string[] {
  if (!rows || rows.length === 0) return [];
  const serials: string[] = [];
  for (const row of rows) {
    if (row.status === 'RECUSADO' || row.status === 'CANCELADO') continue;
    for (const fulf of row.fulfillments ?? []) {
      const serial = fulf.inventory.serialNumber?.trim();
      if (fulf.inventory.status === 'ESTOQUE_GESTOR' && serial) serials.push(serial);
    }
  }
  return serials;
}

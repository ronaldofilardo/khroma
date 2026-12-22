export type ComodatoGroupableRow = {
  readonly id: string; readonly integratorOrgId: string; readonly integratorName: string;
  readonly consumerGroupKey: string; readonly consumerGroupLabel: string;
  readonly activeInstallment: { readonly amount: number; readonly canSendBoleto: boolean } | null;
};

export type ComodatoClientGroup<T extends ComodatoGroupableRow> = {
  readonly consumerGroupKey: string; readonly consumerGroupLabel: string;
  readonly totalRows: number; readonly awaitingBoletoCount: number; readonly awaitingBoletoAmount: number;
  readonly rows: readonly T[];
};

export type ComodatoIntegratorGroup<T extends ComodatoGroupableRow> = {
  readonly integratorOrgId: string; readonly integratorName: string;
  readonly totalRows: number; readonly awaitingBoletoCount: number; readonly awaitingBoletoAmount: number;
  readonly clients: readonly ComodatoClientGroup<T>[];
};

export const UNLINKED_CONSUMER_GROUP_KEY = 'sem-cliente';
export const UNLINKED_CONSUMER_GROUP_LABEL = 'Sem cliente vinculado';

const roundMoney = (val: number): number => Math.round(val * 100) / 100;

/** Gera rótulo opaco determinístico (sem PII nem trecho literal do UUID) via FNV-1a 32-bit. */
export function formatOpaqueConsumerLabel(consumerAccountId: string | null | undefined): string {
  if (!consumerAccountId) return UNLINKED_CONSUMER_GROUP_LABEL;
  let hash = 0x811c9dc5;
  for (let idx = 0; idx < consumerAccountId.length; idx += 1) {
    hash ^= consumerAccountId.charCodeAt(idx);
    hash = Math.imul(hash, 0x01000193);
  }
  return `Cliente #${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6)}`;
}

export function groupComodatoRowsByIntegratorAndClient<T extends ComodatoGroupableRow>(
  rows: readonly T[],
): readonly ComodatoIntegratorGroup<T>[] {
  const byInt = new Map<string, { name: string; clients: Map<string, { label: string; rows: T[] }> }>();
  for (const row of rows) {
    let intEntry = byInt.get(row.integratorOrgId);
    if (!intEntry) { intEntry = { name: row.integratorName, clients: new Map() }; byInt.set(row.integratorOrgId, intEntry); }
    let cliEntry = intEntry.clients.get(row.consumerGroupKey);
    if (!cliEntry) { cliEntry = { label: row.consumerGroupLabel, rows: [] }; intEntry.clients.set(row.consumerGroupKey, cliEntry); }
    cliEntry.rows.push(row);
  }
  return Array.from(byInt.entries()).map(([integratorOrgId, intEntry]) => {
    const clients: ComodatoClientGroup<T>[] = Array.from(intEntry.clients.entries()).map(([key, cli]) => {
      const eligible = cli.rows.filter((row) => row.activeInstallment?.canSendBoleto);
      const awaitingBoletoAmount = roundMoney(eligible.reduce((sum, row) => sum + (row.activeInstallment?.amount ?? 0), 0));
      return { consumerGroupKey: key, consumerGroupLabel: cli.label, totalRows: cli.rows.length, awaitingBoletoCount: eligible.length, awaitingBoletoAmount, rows: cli.rows };
    }).sort((left, right) => (left.consumerGroupKey === UNLINKED_CONSUMER_GROUP_KEY ? 1 : 0) - (right.consumerGroupKey === UNLINKED_CONSUMER_GROUP_KEY ? 1 : 0) || right.awaitingBoletoCount - left.awaitingBoletoCount || left.consumerGroupLabel.localeCompare(right.consumerGroupLabel, 'pt-BR'));
    return {
      integratorOrgId, integratorName: intEntry.name,
      totalRows: clients.reduce((sum, cli) => sum + cli.totalRows, 0),
      awaitingBoletoCount: clients.reduce((sum, cli) => sum + cli.awaitingBoletoCount, 0),
      awaitingBoletoAmount: roundMoney(clients.reduce((sum, cli) => sum + cli.awaitingBoletoAmount, 0)),
      clients,
    };
  }).sort((left, right) => left.integratorName.localeCompare(right.integratorName, 'pt-BR'));
}

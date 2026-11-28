/** Formata valor monetário em BRL. */
export function formatMoney(amount: number | null | undefined): string {
  if (amount == null || isNaN(amount)) return 'R$ 0,00';
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Formata data ISO (YYYY-MM-DD) para DD/MM/AAAA. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

/** Retorna a data de hoje no formato ISO (YYYY-MM-DD). */
export function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0]!;
}

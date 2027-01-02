/** Formata valor monetário em BRL. */
export function formatMoney(amount: number | null | undefined): string {
  if (amount == null || isNaN(amount)) return 'R$ 0,00';
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

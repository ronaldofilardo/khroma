export function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const DUE_DAY_OPTIONS: readonly { readonly value: string; readonly label: string }[] = Array.from(
  { length: 31 },
  (_, index) => ({
    value: String(index + 1),
    label: `Dia ${index + 1}`,
  }),
);

export function formatPriceOrDefault(price: number | null, fallback = 'sem preço'): string {
  return price !== null ? formatMoney(price) : fallback;
}

export function formatMonthlyPrice(price: number | null): string {
  return price !== null ? `${formatMoney(price)}/mês` : 'sem preço vigente';
}
export function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatPriceOrDefault(price: number | null, fallback = 'sem preço'): string {
  return price !== null ? formatMoney(price) : fallback;
}

export function formatMonthlyPrice(price: number | null): string {
  return price !== null ? `${formatMoney(price)}/mês` : 'sem preço vigente';
}
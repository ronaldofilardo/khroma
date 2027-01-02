export function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatMonthlyPrice(price: number | null): string {
  return price !== null ? `${formatMoney(price)}/mês` : 'sem preço vigente';
}
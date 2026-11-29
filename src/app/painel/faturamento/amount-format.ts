/** Formatação de valores, datas e montantes das seções de faturamento. */

export function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function toNumber(value: { toString(): string }): number {
  return Number(String(value));
}

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
});

const BRL_COMPACT_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export function formatCurrencyBrl(value: number): string {
  return BRL_FORMATTER.format(Number.isFinite(value) ? value : 0);
}

export function formatCompactBrl(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')} mi`;
  if (abs >= 10_000) return `${sign}R$ ${Math.round(abs / 1_000)} mil`;
  return BRL_COMPACT_FORMATTER.format(safe);
}

export function formatShortPeriod(period: string): string {
  const [year, month] = period.split('-');
  if (!year || !month) return period;
  return `${month}/${year.slice(2)}`;
}

export const MS_PER_DAY = 86_400_000;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Início do dia (00:00:00.000 UTC) da data informada. */
export function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Fim do dia (23:59:59.999 UTC) da data informada. */
export function endOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
}

/** Data de vencimento do período (AAAA-MM): dia escolhido com clamp no fim do mês. */
export function getPeriodDueDate(period: string, dueDay: number): Date {
  const [yearPart, monthPart] = period.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Math.max(dueDay, 1), lastDay);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/** Dias de calendário entre duas datas (arredondamento para o dia mais próximo). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

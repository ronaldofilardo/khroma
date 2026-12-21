export const CLOSING_SOON_DAYS = 3;
export const COMODATO_SOON_DAYS = 5;

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export type ClosingOverdueBracket = 'ATRASO_1_30' | 'ATRASO_31_60' | 'ATRASO_60_MAIS';

export function isWithinUpcomingWindow(targetDate: Date, now: Date, windowDays: number): boolean {
  const diffMs = targetDate.getTime() - now.getTime();
  return diffMs >= 0 && diffMs <= windowDays * MS_PER_DAY;
}

export function isSlaExpired(referenceDate: Date, now: Date, slaHours: number): boolean {
  return now.getTime() - referenceDate.getTime() >= slaHours * MS_PER_HOUR;
}

export function classifyClosingOverdueBracket(dueDate: Date, now: Date): ClosingOverdueBracket | null {
  const diffMs = now.getTime() - dueDate.getTime();
  if (diffMs <= 0) return null;
  const days = Math.floor(diffMs / MS_PER_DAY);
  if (days <= 0) return null;
  if (days <= 30) return 'ATRASO_1_30';
  if (days <= 60) return 'ATRASO_31_60';
  return 'ATRASO_60_MAIS';
}

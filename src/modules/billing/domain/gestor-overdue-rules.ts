export type OverdueBucket = 'EM_DIA' | 'ATRASO_1_30' | 'ATRASO_31_60' | 'ATRASO_60_MAIS';

export type PaymentOriginLabel = 'Asaas' | 'Baixa manual' | '—';

const SAO_PAULO_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const MS_PER_DAY = 86_400_000;

export function getSaoPauloDateKey(date: Date): string {
  return SAO_PAULO_FORMATTER.format(date);
}

export function getSaoPauloPeriod(date: Date): string {
  return getSaoPauloDateKey(date).slice(0, 7);
}

function dateKeyToUtcMidnightMs(dateKey: string): number {
  const [yearText, monthText, dayText] = dateKey.split('-');
  return Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText));
}

export function diffSaoPauloCalendarDays(laterDate: Date, earlierDate: Date): number {
  const laterMs = dateKeyToUtcMidnightMs(getSaoPauloDateKey(laterDate));
  const earlierMs = dateKeyToUtcMidnightMs(getSaoPauloDateKey(earlierDate));
  return Math.round((laterMs - earlierMs) / MS_PER_DAY);
}

export function calculateChargeDaysOverdue(status: string, dueDate: Date, now: Date): number {
  if (status === 'PAGA' || status === 'CANCELADA' || status === 'ESTORNADA') return 0;
  if (status !== 'VENCIDA' && status !== 'EMITIDA') return 0;
  return Math.max(0, diffSaoPauloCalendarDays(now, dueDate));
}

export function classifyOverdueBucket(status: string, dueDate: Date, now: Date): OverdueBucket {
  const days = calculateChargeDaysOverdue(status, dueDate, now);
  if (days <= 0) return 'EM_DIA';
  if (days <= 30) return 'ATRASO_1_30';
  if (days <= 60) return 'ATRASO_31_60';
  return 'ATRASO_60_MAIS';
}

export function resolvePaymentOriginLabel(settlementSource: string | null | undefined): PaymentOriginLabel {
  if (settlementSource === 'ASAAS_WEBHOOK' || settlementSource === 'ASAAS_SYNC') return 'Asaas';
  if (settlementSource === 'MANUAL') return 'Baixa manual';
  return '—';
}

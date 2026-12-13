/**
 * Ciclo de cobrança da licença do integrador (Fase 3).
 * 1ª cheia: paga na ativação, pelo mecanismo existente (fora do fechamento).
 * 2ª: proporcional (D-33), cobrada no fechamento do mês seguinte à ativação.
 * 3ª em diante: cheia, cobrada no fechamento mensal.
 */
import { calculateSecondInstallment } from './second-installment-rules';

export type LicenseTiming =
  | { readonly kind: 'SKIP' }
  | { readonly kind: 'PRORATA'; readonly activationDate: Date; readonly cycle: 2 }
  | { readonly kind: 'FULL'; readonly cycle: number | null };

function toMonthIndex(year: number, monthZeroBased: number): number {
  return year * 12 + monthZeroBased;
}

/** Período AAAA-MM convertido no mesmo índice mensal usado para a ativação. */
function parsePeriodIndex(period: string): number {
  const [year = 0, month = 1] = period.split('-').map(Number);
  return toMonthIndex(year, month - 1);
}

/**
 * Decide o ciclo da licença no fechamento do período. Ativação sem data
 * (dado antigo) segue como cheia, como antes desta regra.
 */
export function getLicenseTiming(enabledAt: Date | null | undefined, period: string): LicenseTiming {
  if (!enabledAt) return { kind: 'FULL', cycle: null };
  const enabledIndex = toMonthIndex(enabledAt.getUTCFullYear(), enabledAt.getUTCMonth());
  const monthsAfterEnablement = parsePeriodIndex(period) - enabledIndex;
  if (monthsAfterEnablement < 1) return { kind: 'SKIP' };
  if (monthsAfterEnablement === 1) return { kind: 'PRORATA', activationDate: enabledAt, cycle: 2 };
  return { kind: 'FULL', cycle: monthsAfterEnablement + 1 };
}

/** Valor da 2ª parcela pro-rata, pelo motor D-33 já existente. */
export function computeProrataAmount(
  activationDate: Date,
  unitPrice: number,
  dueDay: number,
): { readonly amount: number; readonly daysDiff: number } {
  const result = calculateSecondInstallment({ baseMonthly: unitPrice, activationDate, dueDay });
  return { amount: result.secondInstallmentAmount, daysDiff: result.daysDiff };
}

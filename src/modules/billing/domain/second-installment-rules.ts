import { roundAmount, toNumber, type NumericLike } from './decimal-rules';
import {
  calculateDaysDiff,
  getLastDayOfMonth,
  getMonthTurnover,
  toIsoDateOnly,
} from './month-turnover-rules';

interface SecondInstallmentInput {
  baseMonthly: NumericLike;
  activationDate: Date;
  dueDay: number;
}

export interface SecondInstallmentCalculationDetails {
  activationDate: string;
  dueDay: number;
  daysInMonth: number;
  monthTurnover: string;
  daysDiff: number;
  dailyRate: string;
  baseMonthly: string;
}

export interface SecondInstallmentResult {
  secondInstallmentAmount: number;
  daysDiff: number;
  daysInMonth: number;
  dailyRate: number;
  monthTurnover: Date;
  calculationDetails: SecondInstallmentCalculationDetails;
}

/**
 * 2ª parcela pro-rata (regra D-33): correção entre a ativação e a virada do
 * mês. Valor diário = base mensal / dias do mês de ativação.
 */
export function calculateSecondInstallment(input: SecondInstallmentInput): SecondInstallmentResult {
  const baseMonthly = toNumber(input.baseMonthly);
  const activationDate = new Date(input.activationDate);
  const dueDay = input.dueDay;

  if (dueDay < 1 || dueDay > 31) {
    throw new Error('dueDay deve estar entre 1 e 31');
  }

  const monthTurnover = getMonthTurnover(activationDate, dueDay);
  const daysDiff = calculateDaysDiff(activationDate, monthTurnover);
  const daysInMonth = getLastDayOfMonth(activationDate);
  const dailyRate = baseMonthly / daysInMonth;
  const roundedDailyRate = roundAmount(dailyRate, 4);

  return {
    secondInstallmentAmount: roundAmount(dailyRate * daysDiff, 2),
    daysDiff,
    daysInMonth,
    dailyRate: roundedDailyRate,
    monthTurnover,
    calculationDetails: {
      activationDate: toIsoDateOnly(activationDate),
      dueDay,
      daysInMonth,
      monthTurnover: toIsoDateOnly(monthTurnover),
      daysDiff,
      dailyRate: roundedDailyRate.toFixed(4),
      baseMonthly: baseMonthly.toFixed(2),
    },
  };
}

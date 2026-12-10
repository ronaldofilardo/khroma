import { roundAmount, toNumber, type NumericLike } from './decimal-rules';
import {
  calculateSecondInstallment,
  type SecondInstallmentResult,
} from './second-installment-rules';

type MarginBreakdownInput = {
  khromaLicensePrice: NumericLike;
  comodatoAmount: NumericLike;
  monthlyServicesAmount: NumericLike;
  marginPercent: NumericLike;
};

type MarginBreakdownResult = {
  baseMonthly: number;
  marginAmount: number;
  finalClientAmount: number;
};

type CompleteMarginConfigInput = MarginBreakdownInput & {
  activationDate?: Date;
  dueDay?: number;
};

/** Cálculo base da mensalidade recorrente (plano margem §4.1). */
export function calculateMarginBreakdown(input: MarginBreakdownInput): MarginBreakdownResult {
  const license = toNumber(input.khromaLicensePrice);
  const comodato = toNumber(input.comodatoAmount);
  const services = toNumber(input.monthlyServicesAmount);
  const percent = toNumber(input.marginPercent);

  const baseMonthly = roundAmount(license + comodato + services);
  const marginAmount = roundAmount(baseMonthly * (percent / 100));

  return {
    baseMonthly,
    marginAmount,
    finalClientAmount: roundAmount(baseMonthly + marginAmount),
  };
}

type CompleteMarginConfigResult = MarginBreakdownResult & {
  secondInstallment?: SecondInstallmentResult;
};

/** Breakdown completo; a 2ª parcela só entra com ativação e dueDay informados. */
export function calculateCompleteMarginConfig(
  input: CompleteMarginConfigInput,
): CompleteMarginConfigResult {
  const breakdown = calculateMarginBreakdown(input);

  const secondInstallment =
    input.activationDate !== undefined && input.dueDay !== undefined
      ? calculateSecondInstallment({
          baseMonthly: breakdown.baseMonthly,
          activationDate: input.activationDate,
          dueDay: input.dueDay,
        })
      : undefined;

  return secondInstallment === undefined
    ? breakdown
    : { ...breakdown, secondInstallment };
}

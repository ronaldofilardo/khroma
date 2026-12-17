import { roundAmount } from './decimal-rules';

export const RESCISSION_RETURN_WINDOW_DAYS = 30;
export const RESCISSION_PENALTY_RATE = 0.2;

export type RescissionPenaltyResult = {
  readonly remainingBalance: number;
  readonly penaltyAmount: number;
  /** Pagar multa de 20% não transfere a propriedade do hardware ao integrador. */
  readonly hardwareOwnershipRetained: true;
};

/**
 * Multa rescisória de 20% sobre o saldo restante do comodato (24/36/48x),
 * aplicada quando o integrador não devolve/reinstala em até 30 dias.
 */
export function computeRescissionPenalty(input: {
  readonly remainingInstallments: number;
  readonly installmentAmount: number;
}): RescissionPenaltyResult {
  const safeRemaining = Math.max(0, Math.floor(input.remainingInstallments));
  const safeInstallment = Math.max(0, input.installmentAmount);
  const remainingBalance = roundAmount(safeRemaining * safeInstallment);
  const penaltyAmount = roundAmount(remainingBalance * RESCISSION_PENALTY_RATE);
  return {
    remainingBalance,
    penaltyAmount,
    hardwareOwnershipRetained: true,
  };
}

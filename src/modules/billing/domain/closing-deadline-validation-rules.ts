/**
 * Validações dos prazos do fechamento (F36.3). Funções puras.
 */

const MAX_DEADLINE_DAYS = 60;

export function validateSettlementDay(value: number): string | null {
  if (!Number.isInteger(value) || value < 1 || value > 31) {
    return 'Dia de acerto deve estar entre 1 e 31.';
  }
  return null;
}

function isDeadlineDays(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= MAX_DEADLINE_DAYS;
}

export function validateDeadlineValues(input: {
  readonly contestationDays: number;
  readonly minDaysBeforeDue: number;
}): string | null {
  if (!isDeadlineDays(input.contestationDays)) {
    return 'Dias de contestação devem estar entre 0 e 60.';
  }
  if (!isDeadlineDays(input.minDaysBeforeDue)) {
    return 'Antecedência mínima do boleto deve estar entre 0 e 60 dias.';
  }
  return null;
}

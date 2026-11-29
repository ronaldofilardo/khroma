/** Dias de inadimplência: inteiros não negativos; tolerância e bloqueio são independentes. */
export function getPolicyDaysValidationError(input: {
  readonly blockAfterDays: number;
  readonly toleranceDays: number;
}): string | null {
  if (!Number.isInteger(input.blockAfterDays) || input.blockAfterDays < 0) {
    return 'Dias até o bloqueio devem ser um número inteiro maior ou igual a zero.';
  }
  if (!Number.isInteger(input.toleranceDays) || input.toleranceDays < 0) {
    return 'Dias de tolerância devem ser um número inteiro maior ou igual a zero.';
  }
  return null;
}

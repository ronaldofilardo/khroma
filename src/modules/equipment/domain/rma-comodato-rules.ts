export type RmaCalculationResult = {
  readonly remainingMonths: number;
  readonly newMonthsTotal: number;
  readonly newMonthsElapsed: number;
};

export function calculateRmaComodatoTransfer(
  totalMonths: number,
  elapsedMonths: number,
): RmaCalculationResult {
  const safeTotal = Math.max(0, totalMonths);
  const safeElapsed = Math.min(safeTotal, Math.max(0, elapsedMonths));
  const remainingMonths = safeTotal - safeElapsed;

  return {
    remainingMonths,
    newMonthsTotal: safeTotal,
    newMonthsElapsed: safeElapsed,
  };
}

export function validateRmaSerials(
  oldSerial: string,
  newSerial: string,
): { valid: boolean; error?: string } {
  const oldTrim = oldSerial.trim();
  const newTrim = newSerial.trim();

  if (!oldTrim || !newTrim) {
    return { valid: false, error: 'Ambos os números de série (antigo e novo) são obrigatórios.' };
  }
  if (oldTrim.toUpperCase() === newTrim.toUpperCase()) {
    return { valid: false, error: 'O novo número de série deve ser diferente do número antigo com defeito.' };
  }
  return { valid: true };
}

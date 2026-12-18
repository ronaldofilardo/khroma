const DAY_MS = 86_400_000;

export type DisputeSlaStatus = 'NO_PRAZO' | 'ATENCAO' | 'ATRASADA';

/**
 * Classifica urgência da contestação aberta antes do limite de vencimento do integrador.
 * Referência: `dueDate - minDaysBeforeDue` (ou `cutoffDate + minDaysBeforeDue` quando pré-emissão).
 */
export function computeDisputeSlaStatus(input: {
  readonly now: Date;
  readonly dueDate: Date | null;
  readonly cutoffDate: Date | null;
  readonly minDaysBeforeDue: number;
}): DisputeSlaStatus {
  let deadlineMs: number | null = null;
  if (input.dueDate !== null) {
    deadlineMs = input.dueDate.getTime() - input.minDaysBeforeDue * DAY_MS;
  } else if (input.cutoffDate !== null) {
    deadlineMs = input.cutoffDate.getTime() + input.minDaysBeforeDue * DAY_MS;
  }
  if (deadlineMs === null) return 'NO_PRAZO';

  const remainingMs = deadlineMs - input.now.getTime();
  if (remainingMs < 0) return 'ATRASADA';
  if (remainingMs <= 2 * DAY_MS) return 'ATENCAO';
  return 'NO_PRAZO';
}

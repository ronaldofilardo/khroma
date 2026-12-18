/**
 * Regras de prazos do fechamento (F36.3): vencimento pelo dia de acerto e
 * vigência dos prazos configurados pelo SUPORTE. Funções puras.
 */

const DAY_MS = 86_400_000;

export interface DeadlineConfigSnapshot {
  readonly id: string;
  readonly version: number;
  readonly contestationDays: number;
  readonly minDaysBeforeDue: number;
  readonly validFrom: Date;
  readonly validTo: Date | null;
}

/** Vencimento: dia de acerto no mês seguinte ao período, ajustado ao fim do mês. Meio-dia UTC. */
export function resolveSettlementDueDate(period: string, settlementDay: number): Date {
  const [yearText, monthText] = period.split('-');
  const year = Number(yearText);
  const dueMonthIndex = Number(monthText);
  const lastDayOfDueMonth = new Date(Date.UTC(year, dueMonthIndex + 1, 0)).getUTCDate();
  const day = Math.min(settlementDay, lastDayOfDueMonth);
  return new Date(Date.UTC(year, dueMonthIndex, day, 12));
}

/** Vigência atual: validFrom <= at < validTo (ou aberta). Maior versão vence. */
export function findCurrentDeadlineConfig(
  configs: readonly DeadlineConfigSnapshot[],
  at: Date,
): DeadlineConfigSnapshot | null {
  const instant = at.getTime();
  const matches = configs.filter(
    (config) =>
      config.validFrom.getTime() <= instant &&
      (config.validTo === null || config.validTo.getTime() > instant),
  );
  if (matches.length === 0) return null;
  return matches.reduce((latest, config) => (config.version > latest.version ? config : latest));
}

/** O boleto só pode ser emitido se o vencimento estiver a pelo menos minDaysBeforeDue dias à frente. */
export function getDueDateAheadError(input: {
  readonly dueDate: Date;
  readonly now: Date;
  readonly minDaysBeforeDue: number;
}): string | null {
  const earliestAllowed = input.now.getTime() + input.minDaysBeforeDue * DAY_MS;
  if (input.dueDate.getTime() < earliestAllowed) {
    return `Vencimento a menos de ${input.minDaysBeforeDue} dias. Ajuste a data de acerto do integrador antes de emitir.`;
  }
  return null;
}

/** Valida na geração se a janela de contestação + antecedência mínima cabe antes do vencimento (G4). */
export function getGenerationDeadlineError(input: {
  readonly cutoffDate: Date;
  readonly dueDate: Date;
  readonly minDaysBeforeDue: number;
}): string | null {
  const earliestEmissionDue = input.cutoffDate.getTime() + input.minDaysBeforeDue * DAY_MS;
  if (earliestEmissionDue > input.dueDate.getTime()) {
    return `Janela incompatível: corte + ${input.minDaysBeforeDue} dias ultrapassa o vencimento (${input.dueDate.toISOString().slice(0, 10)}). Ajuste o dia de acerto ou os prazos.`;
  }
  return null;
}

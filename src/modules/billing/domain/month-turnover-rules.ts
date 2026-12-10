/**
 * Virada de vencimento (dueDay) e contagem de dias de correção pro-rata.
 * Datas de negócio em UTC, sem fuso — a data parseada em ISO vira UTC.
 */

/** Último dia do mês da data, em UTC. */
export function getLastDayOfMonth(date: Date): number {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
}

/** Formato de data isolado (YYYY-MM-DD) em UTC. */
export function toIsoDateOnly(date: Date): string {
  return date.toISOString().split('T')[0] ?? '';
}

/**
 * Próxima virada de vencimento após a ativação. `dueDay` maior que o mês da
 * ativação rola para o mês seguinte com o dia ajustado ao mês de ativação.
 */
export function getMonthTurnover(activationDate: Date, dueDay: number): Date {
  const activationYear = activationDate.getUTCFullYear();
  const activationMonth = activationDate.getUTCMonth();
  const activationDay = activationDate.getUTCDate();
  const daysInActivationMonth = getLastDayOfMonth(activationDate);

  const dueDayOverflowsMonth = dueDay > daysInActivationMonth;
  const mustRollOver = activationDay > dueDay || dueDayOverflowsMonth;

  let turnoverMonth = activationMonth;
  let turnoverYear = activationYear;
  if (mustRollOver) {
    turnoverMonth = activationMonth + 1;
    if (turnoverMonth > 11) {
      turnoverMonth = 0;
      turnoverYear = activationYear + 1;
    }
  }

  const effectiveDueDay = Math.min(dueDay, daysInActivationMonth);
  return new Date(Date.UTC(turnoverYear, turnoverMonth, effectiveDueDay));
}

/** Dias corridos entre a ativação e a virada, em UTC. */
export function calculateDaysDiff(activationDate: Date, monthTurnover: Date): number {
  const activation = Date.UTC(
    activationDate.getUTCFullYear(),
    activationDate.getUTCMonth(),
    activationDate.getUTCDate(),
  );
  const turnover = Date.UTC(
    monthTurnover.getUTCFullYear(),
    monthTurnover.getUTCMonth(),
    monthTurnover.getUTCDate(),
  );
  return Math.round((turnover - activation) / (1000 * 60 * 60 * 24));
}
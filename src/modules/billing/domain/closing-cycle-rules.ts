/**
 * Ciclo do fechamento (F36.4): versões, corte da contestação e emissão.
 * Funções puras; as mensagens são as exibidas ao usuário.
 */

import { addDays } from './billing-date-utils';

export function computeCutoffDate(generatedAt: Date, contestationDays: number): Date {
  return addDays(generatedAt, contestationDays);
}

interface ReportWindow {
  readonly status: string;
  readonly cutoffDate: Date | null;
  readonly now: Date;
}

/** Contestação aceita só em relatório GERADO e antes do corte. */
export function getContestationError(input: ReportWindow): string | null {
  if (input.status !== 'GERADO') return 'Este fechamento não aceita mais contestações.';
  if (input.cutoffDate === null || input.now.getTime() >= input.cutoffDate.getTime()) {
    return 'O prazo de contestação deste fechamento já encerrou.';
  }
  return null;
}

/** Cobrança principal só sai depois do corte, e só de relatório GERADO. */
export function getEmissionError(input: ReportWindow): string | null {
  if (input.status !== 'GERADO') return 'Fechamento já emitido ou encerrado.';
  if (input.cutoffDate === null || input.now.getTime() < input.cutoffDate.getTime()) {
    return 'A contestação deste fechamento ainda está aberta.';
  }
  return null;
}

/** Nova versão do mesmo período só se a última ainda estiver aberta e sem contestação aberta. */
export function getRegenerationError(input: {
  readonly latest: { readonly status: string; readonly cutoffDate: Date | null } | null;
  readonly openDisputes: number;
  readonly now: Date;
}): string | null {
  if (input.latest === null) return null;
  const window = { status: input.latest.status, cutoffDate: input.latest.cutoffDate, now: input.now };
  const contestationError = getContestationError(window);
  if (contestationError !== null) {
    return input.latest.status === 'GERADO'
      ? contestationError
      : 'Fechamento já emitido, substituído ou encerrado.';
  }
  if (input.openDisputes > 0) {
    return 'Há contestações abertas. Resolva-as antes de gerar nova versão.';
  }
  return null;
}

/** Valor cobrado na principal: total menos o que ficou fora (contestação aberta ou cancelada). */
export function computeChargedAmount(total: number, excluded: number): number {
  return Math.round((total - excluded) * 100) / 100;
}

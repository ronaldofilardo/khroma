import type { GestorAsaasConnectionState } from './gestor-asaas-status-rules';
import { getSaoPauloDateKey, getSaoPauloPeriod } from './gestor-overdue-rules';

export type ClosingHealthStatus = 'EM_DIA' | 'PENDENTE' | 'ATRASADO';
export type HealthSemaphore = 'VERDE' | 'AMARELO' | 'VERMELHO';
export type MonthlyAdherence = { readonly paidCount: number; readonly totalCount: number; readonly ratePercent: number | null };
export type MonthlyHealthEvolutionPoint = MonthlyAdherence & { readonly period: string; readonly closingStatus: ClosingHealthStatus | null };
type ClosingReportRef = { readonly status: string; readonly cutoffDate: Date | null; readonly dueDate: Date | null };

const OPEN_CLOSING_STATUSES = new Set(['GERADO', 'AGUARDANDO_RESOLUCAO', 'AGUARDANDO_PAGAMENTO']);

export function classifyClosingHealth(latestReport: ClosingReportRef | null, now: Date): ClosingHealthStatus {
  if (latestReport === null) return 'EM_DIA';
  if (latestReport.status === 'VENCIDO') return 'ATRASADO';
  if (!OPEN_CLOSING_STATUSES.has(latestReport.status)) return 'EM_DIA';
  const deadline = latestReport.cutoffDate ?? latestReport.dueDate;
  if (deadline === null) return 'PENDENTE';
  return getSaoPauloDateKey(deadline) < getSaoPauloDateKey(now) ? 'ATRASADO' : 'PENDENTE';
}

export function classifyPortfolioClosingHealth(reports: readonly ClosingReportRef[], now: Date): ClosingHealthStatus {
  const states = reports.map((report) => classifyClosingHealth(report, now));
  if (states.includes('ATRASADO')) return 'ATRASADO';
  return states.includes('PENDENTE') ? 'PENDENTE' : 'EM_DIA';
}

export function classifyHealthSemaphore(input: {
  readonly closingStatus: ClosingHealthStatus;
  readonly connectionState: GestorAsaasConnectionState;
  readonly overdue1to30Count: number;
  readonly overdue31to60Count: number;
  readonly overdue60PlusCount: number;
  readonly openDisputesCount: number;
  readonly isSyncStale: boolean;
  readonly hasActiveAccessBlock?: boolean;
}): HealthSemaphore {
  const severeOverdue = input.overdue31to60Count + input.overdue60PlusCount;
  if (input.hasActiveAccessBlock || input.closingStatus === 'ATRASADO' || input.connectionState === 'ERRO_CONEXAO' || severeOverdue > 0) return 'VERMELHO';
  const hasWarning =
    input.connectionState === 'HABILITADO_NAO_CONECTADO' ||
    input.overdue1to30Count > 0 ||
    input.closingStatus === 'PENDENTE' ||
    input.openDisputesCount > 0 ||
    input.isSyncStale;
  return hasWarning ? 'AMARELO' : 'VERDE';
}

export function calculateMonthlyAdherence(
  charges: readonly { readonly period: string; readonly status: string }[],
  period: string,
): MonthlyAdherence {
  const relevant = charges.filter((row) => row.period === period && row.status !== 'CANCELADA');
  const paidCount = relevant.filter((row) => row.status === 'PAGA').length;
  const totalCount = relevant.length;
  return { paidCount, totalCount, ratePercent: totalCount === 0 ? null : Math.round((paidCount / totalCount) * 100) };
}

export function buildRecentPeriods(now: Date, monthsCount: number): readonly string[] {
  const [yearText, monthText] = getSaoPauloPeriod(now).split('-');
  const baseIndex = Number(yearText) * 12 + (Number(monthText) - 1);
  return Array.from({ length: monthsCount }, (_, offset) => {
    const monthIndex = baseIndex - (monthsCount - 1 - offset);
    return `${Math.floor(monthIndex / 12)}-${String((monthIndex % 12) + 1).padStart(2, '0')}`;
  });
}

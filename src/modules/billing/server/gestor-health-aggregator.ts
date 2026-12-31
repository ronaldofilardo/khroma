import { getSaoPauloPeriod } from '@/modules/billing/domain/gestor-overdue-rules';
import {
  buildRecentPeriods,
  calculateMonthlyAdherence,
  classifyPortfolioClosingHealth,
  type MonthlyHealthEvolutionPoint,
} from '@/modules/billing/domain/gestor-health-rules';
import type { GestorHealthDataset } from './gestor-health-repository';
import { buildConsumersInAttention, countOverdueBuckets } from './gestor-health-attention-builder';
import { mapIntegratorHealthRows } from './gestor-health-integrator-mapper';
import type { GestorPortfolioHealthDto } from './gestor-health-read-types';

export function aggregatePortfolioHealth(dataset: GestorHealthDataset, now: Date): GestorPortfolioHealthDto {
  const currentPeriod = getSaoPauloPeriod(now);
  const integrators = mapIntegratorHealthRows(dataset, currentPeriod, now);
  const consumersInAttention = buildConsumersInAttention(dataset, now);
  const totalBuckets = countOverdueBuckets(dataset.charges, now);
  const openDisputesTotal = integrators.reduce((sum, entry) => sum + entry.openDisputesCount, 0);
  return {
    updatedAtIso: now.toISOString(),
    attention: {
      overdueClosingsCount: integrators.filter((entry) => entry.closingStatus === 'ATRASADO').length,
      blockedIntegratorsCount: integrators.filter((entry) => entry.hasActiveAccessBlock).length,
      asaasAttentionCount: integrators.filter(
        (entry) => entry.connectionState === 'HABILITADO_NAO_CONECTADO' || entry.connectionState === 'ERRO_CONEXAO',
      ).length,
      consumersOver30DaysCount: consumersInAttention.filter((entry) => entry.overdueBucket !== 'ATRASO_1_30').length,
      openDisputesCount: openDisputesTotal,
      unassignedLeadsCount: dataset.unassignedLeadsCount,
    },
    kpis: {
      activeIntegratorsCount: integrators.length,
      adherence: calculateMonthlyAdherence(dataset.charges, currentPeriod),
      ...totalBuckets,
      activeConsumersCount: dataset.consumers.length,
      activeLicensesCount: integrators.reduce((sum, entry) => sum + entry.activeLicensesCount, 0),
      openDisputesCount: openDisputesTotal,
    },
    integrators,
    consumersInAttention,
  };
}

export function buildEvolution6Months(dataset: GestorHealthDataset, now: Date): readonly MonthlyHealthEvolutionPoint[] {
  const closingsByPeriod = new Map<string, GestorHealthDataset['closings'][number][]>();
  for (const report of dataset.closings) {
    const bucket = closingsByPeriod.get(report.period);
    if (bucket) bucket.push(report);
    else closingsByPeriod.set(report.period, [report]);
  }
  return buildRecentPeriods(now, 6).map((period) => {
    const reports = closingsByPeriod.get(period) ?? [];
    return {
      period,
      ...calculateMonthlyAdherence(dataset.charges, period),
      closingStatus: reports.length > 0 ? classifyPortfolioClosingHealth(reports, now) : null,
    };
  });
}

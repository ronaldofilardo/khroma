import {
  classifyGestorAsaasState,
  isAsaasSyncStale,
  isIntegratorAsaasEnabled,
} from '@/modules/billing/domain/gestor-asaas-status-rules';
import { getSaoPauloPeriod } from '@/modules/billing/domain/gestor-overdue-rules';
import {
  buildRecentPeriods,
  calculateMonthlyAdherence,
  classifyClosingHealth,
  classifyHealthSemaphore,
  type MonthlyHealthEvolutionPoint,
} from '@/modules/billing/domain/gestor-health-rules';
import type { GestorHealthDataset } from './gestor-health-repository';
import { buildConsumersInAttention, countOverdueBuckets } from './gestor-health-attention-builder';
import type { GestorIntegratorHealthDto, GestorPortfolioHealthDto } from './gestor-health-read-types';

export function aggregatePortfolioHealth(dataset: GestorHealthDataset, now: Date): GestorPortfolioHealthDto {
  const currentPeriod = getSaoPauloPeriod(now);
  const asaasByOrg = new Map(dataset.asaasAccounts.map((acc) => [acc.organizationId, acc]));
  const disputesByOrg = new Map(dataset.openDisputes.map((row) => [row.organizationId, row._count._all]));
  const latestClosingByOrg = new Map<string, GestorHealthDataset['closings'][number]>();
  for (const report of dataset.closings) {
    if (!latestClosingByOrg.has(report.organizationId)) latestClosingByOrg.set(report.organizationId, report);
  }
  const integrators: GestorIntegratorHealthDto[] = dataset.integrators.map((org) => {
    const orgCharges = dataset.charges.filter((row) => row.organizationId === org.id);
    const orgConsumers = dataset.consumers.filter((row) => row.organizationId === org.id);
    const asaas = asaasByOrg.get(org.id) ?? null;
    const connectionState = classifyGestorAsaasState({
      paymentFlow: org.paymentFlow,
      usesAsaas: org.usesAsaas,
      accountStatus: asaas?.status ?? null,
    });
    const isSyncStale = isAsaasSyncStale(connectionState, asaas?.lastSyncAt ?? null, now);
    const buckets = countOverdueBuckets(orgCharges, now);
    const closingStatus = classifyClosingHealth(latestClosingByOrg.get(org.id) ?? null, now);
    const openDisputesCount = disputesByOrg.get(org.id) ?? 0;
    return {
      integratorId: org.id,
      integratorName: org.name,
      consumersCount: orgConsumers.length,
      activeLicensesCount: orgConsumers.reduce(
        (sum, entry) => sum + entry.items.filter((unit) => unit.status === 'LIGADO').length,
        0,
      ),
      asaasEnabled: isIntegratorAsaasEnabled(org.paymentFlow, org.usesAsaas),
      connectionState,
      lastSyncAt: asaas?.lastSyncAt?.toISOString() ?? null,
      isSyncStale,
      adherence: calculateMonthlyAdherence(orgCharges, currentPeriod),
      ...buckets,
      closingStatus,
      openDisputesCount,
      semaphore: classifyHealthSemaphore({ closingStatus, connectionState, ...buckets, openDisputesCount, isSyncStale }),
    };
  });
  const consumersInAttention = buildConsumersInAttention(dataset, now);
  const totalBuckets = countOverdueBuckets(dataset.charges, now);
  const openDisputesTotal = integrators.reduce((sum, entry) => sum + entry.openDisputesCount, 0);
  return {
    updatedAtIso: now.toISOString(),
    attention: {
      overdueClosingsCount: integrators.filter((entry) => entry.closingStatus === 'ATRASADO').length,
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
  const closingByPeriod = new Map<string, GestorHealthDataset['closings'][number]>();
  for (const report of dataset.closings) {
    if (!closingByPeriod.has(report.period)) closingByPeriod.set(report.period, report);
  }
  return buildRecentPeriods(now, 6).map((period) => {
    const report = closingByPeriod.get(period) ?? null;
    return {
      period,
      ...calculateMonthlyAdherence(dataset.charges, period),
      closingStatus: report ? classifyClosingHealth(report, now) : null,
    };
  });
}

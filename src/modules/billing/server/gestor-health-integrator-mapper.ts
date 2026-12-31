import {
  classifyGestorAsaasState,
  isAsaasSyncStale,
  isIntegratorAsaasEnabled,
} from '@/modules/billing/domain/gestor-asaas-status-rules';
import {
  calculateMonthlyAdherence,
  classifyHealthSemaphore,
  classifyPortfolioClosingHealth,
} from '@/modules/billing/domain/gestor-health-rules';
import { countOverdueBuckets } from './gestor-health-attention-builder';
import type { GestorHealthDataset } from './gestor-health-repository';
import type { GestorIntegratorHealthDto } from './gestor-health-read-types';

type ClosingEntry = GestorHealthDataset['closings'][number];

function groupClosingsByOrg(closings: readonly ClosingEntry[]): Map<string, ClosingEntry[]> {
  const grouped = new Map<string, ClosingEntry[]>();
  for (const report of closings) {
    const existing = grouped.get(report.organizationId);
    if (existing) existing.push(report);
    else grouped.set(report.organizationId, [report]);
  }
  return grouped;
}

function indexFirstBlockReasonByOrg(
  blocks: GestorHealthDataset['activeAccessBlocks'],
): Map<string, string> {
  const byOrg = new Map<string, string>();
  for (const block of blocks) {
    if (!byOrg.has(block.organizationId)) {
      byOrg.set(block.organizationId, block.reason);
    }
  }
  return byOrg;
}

export function mapIntegratorHealthRows(
  dataset: GestorHealthDataset,
  currentPeriod: string,
  now: Date,
): GestorIntegratorHealthDto[] {
  const asaasByOrg = new Map(dataset.asaasAccounts.map((acc) => [acc.organizationId, acc]));
  const disputesByOrg = new Map(dataset.openDisputes.map((row) => [row.organizationId, row._count._all]));
  const closingsByOrg = groupClosingsByOrg(dataset.closings);
  const blockReasonByOrg = indexFirstBlockReasonByOrg(dataset.activeAccessBlocks);

  return dataset.integrators.map((org) => {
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
    const closingStatus = classifyPortfolioClosingHealth(closingsByOrg.get(org.id) ?? [], now);
    const openDisputesCount = disputesByOrg.get(org.id) ?? 0;
    const hasActiveAccessBlock = blockReasonByOrg.has(org.id);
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
      hasActiveAccessBlock,
      activeAccessBlockReason: blockReasonByOrg.get(org.id) ?? null,
      semaphore: classifyHealthSemaphore({
        closingStatus,
        connectionState,
        ...buckets,
        openDisputesCount,
        isSyncStale,
        hasActiveAccessBlock,
      }),
    };
  });
}

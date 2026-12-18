import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { GlobalKpiCards } from '@/app/painel/components/global-kpi-cards';
import { CustodyDirectAlert } from '@/app/painel/components/custody-direct-alert';
import { QuickActionsGrid } from '@/app/painel/components/quick-actions-grid';
import { computeOverviewMetrics } from '@/app/painel/overview-metrics';
import type { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';

type HierarchyResult = Awaited<ReturnType<typeof listHierarchy>>;

/** Visão inicial do SUPORTE: indicadores globais, custódia e ações rápidas. */
export function SuporteOverview({
  hierarchyData,
  role,
}: {
  readonly hierarchyData: HierarchyResult;
  readonly role: string;
}) {
  const managers =
    'managers' in hierarchyData && Array.isArray(hierarchyData.managers) ? hierarchyData.managers : [];
  const unassigned =
    'unassignedIntegrators' in hierarchyData && Array.isArray(hierarchyData.unassignedIntegrators)
      ? hierarchyData.unassignedIntegrators
      : [];
  const metrics = computeOverviewMetrics(managers, unassigned);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Visão Geral &amp; Indicadores Globais
        </Heading>
        <Text tone="secondary" className="mt-1">
          Monitoramento em tempo real do ecossistema de parceiros, carteiras e distribuição.
        </Text>
      </div>
      <GlobalKpiCards
        managersCount={managers.length}
        distributorsCount={metrics.distributorsCount}
        totalIntegrators={metrics.totalIntegrators}
        asaasIntegratorsCount={metrics.asaasIntegratorsCount}
        ownPaymentIntegratorsCount={metrics.ownPaymentIntegratorsCount}
        unassignedCount={unassigned.length}
      />
      {unassigned.length > 0 && <CustodyDirectAlert unassigned={unassigned} />}
      <QuickActionsGrid role={role} />
    </div>
  );
}

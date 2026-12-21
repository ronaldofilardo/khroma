import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { GestorPortfolioHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import { QuickActionsGrid } from '@/app/painel/components/quick-actions-grid';
import { GestorAttentionBanner } from './gestor-attention-banner';
import { GestorKpiGrid } from './gestor-kpi-grid';
import { GestorHealthTable } from './gestor-health-table';
import { formatUpdatedAtPtBr } from './gestor-health-semaphore-badge';

export function GestorOverview({ health }: { readonly health: GestorPortfolioHealthDto }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Heading as="h1" variant="h2">
            Minha Carteira Regional
          </Heading>
          <Text tone="secondary" className="mt-1">
            Saúde operacional e adimplência dos Integradores (quantidades, status e prazos).
          </Text>
        </div>
        <Text tone="muted" className="text-xs">
          Atualizado em {formatUpdatedAtPtBr(health.updatedAtIso)}
        </Text>
      </div>

      <GestorAttentionBanner attention={health.attention} />
      <GestorKpiGrid kpis={health.kpis} />
      <QuickActionsGrid role="GESTOR" />
      <GestorHealthTable integrators={health.integrators} />
    </div>
  );
}

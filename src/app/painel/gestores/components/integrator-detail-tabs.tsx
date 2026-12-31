'use client';

import { useState } from 'react';
import type { GestorIntegratorDetailHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import type { GestorIntegratorB2bSummaryDto } from '@/modules/billing/server/gestor-integrator-b2b-types';
import type { IntegratorConsumerOverviewDto } from '@/modules/hierarchy/server/gestor-integrator-overview-read';
import type { IntegratorAssetsSummaryDto } from '@/modules/hierarchy/server/integrator-assets-dto';
import type { IntegratorChangeDto } from '@/modules/hierarchy/server/integrator-changes-read';
import { InventoryContainer } from './inventory-container';
import { IntegratorConsumersOverview } from './integrator-consumers-overview';
import { IntegratorChangesList } from '@/app/painel/components/integrator-changes-list';
import { IntegratorHealthTab } from './integrator-health-tab';
import { IntegratorB2bTab } from './integrator-b2b-tab';

type DetailTab = 'saude' | 'financeiro-b2b' | 'clientes' | 'equipamentos' | 'alteracoes';

const TABS: readonly { readonly id: DetailTab; readonly label: string }[] = [
  { id: 'saude', label: 'Saúde' },
  { id: 'financeiro-b2b', label: 'Financeiro B2B' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'equipamentos', label: 'Equipamentos' },
  { id: 'alteracoes', label: 'Alterações' },
];

export function IntegratorDetailTabs({
  integratorId,
  initialTab,
  healthDetail,
  b2bSummary,
  consumers,
  summary,
  changes,
}: {
  readonly integratorId: string;
  readonly initialTab: DetailTab;
  readonly healthDetail: GestorIntegratorDetailHealthDto;
  readonly b2bSummary: GestorIntegratorB2bSummaryDto;
  readonly consumers: readonly IntegratorConsumerOverviewDto[];
  readonly summary: IntegratorAssetsSummaryDto;
  readonly changes: readonly IntegratorChangeDto[];
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
              activeTab === tab.id
                ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
                : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'saude' && <IntegratorHealthTab detail={healthDetail} />}
      {activeTab === 'financeiro-b2b' && <IntegratorB2bTab summary={b2bSummary} />}
      {activeTab === 'clientes' && (
        <IntegratorConsumersOverview integratorId={integratorId} consumers={consumers} />
      )}
      {activeTab === 'equipamentos' && <InventoryContainer summary={summary} />}
      {activeTab === 'alteracoes' && (
        <IntegratorChangesList changes={changes} title="Alterações do Integrador" />
      )}
    </div>
  );
}

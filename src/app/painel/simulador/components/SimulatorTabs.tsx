'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { SimulatorCatalogOption } from '@/modules/equipment/server/simulator-catalog-read';
import type { SimulatorTargetAccountDto } from '@/modules/equipment/server/xeqmate-simulator-accounts-read';
import { SignalSimulatorCard } from './SignalSimulatorCard';
import { XeqmateClientControlTable } from './XeqmateClientControlTable';
import { XeqmateSignalFeed, type XeqmateFeedEntry } from './XeqmateSignalFeed';

const TabPlaceholder = () => (
  <div
    role="status"
    aria-label="Carregando aba"
    aria-busy="true"
    className="h-72 animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]"
  />
);
const SimulatorEquipmentsTab = dynamic(
  () => import('./SimulatorEquipmentsTab').then((mod) => mod.SimulatorEquipmentsTab),
  { loading: TabPlaceholder },
);
const SimulatorMapTab = dynamic(
  () => import('./SimulatorMapTab').then((mod) => mod.SimulatorMapTab),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-label="Carregando mapa"
        aria-busy="true"
        className="h-[520px] animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]"
      />
    ),
  },
);

type Props = {
  readonly products: readonly SimulatorCatalogOption[];
  readonly signals: readonly XeqmateFeedEntry[];
  readonly targetAccounts: readonly SimulatorTargetAccountDto[];
  readonly canViewFeed: boolean;
};

type SimulatorTabId = 'feed' | 'equipments' | 'map' | 'sandbox';

export function SimulatorTabs({ products, signals, targetAccounts, canViewFeed }: Props) {
  const [activeTab, setActiveTab] = useState<SimulatorTabId>(canViewFeed ? 'feed' : 'sandbox');
  const [selectedSerial, setSelectedSerial] = useState<string | null>(null);

  if (!canViewFeed) {
    return <SignalSimulatorCard products={products} />;
  }

  function selectSerialForSandbox(serialNumber: string) {
    setSelectedSerial(serialNumber);
    setActiveTab('sandbox');
  }

  function tabClass(tabId: SimulatorTabId) {
    return `rounded px-3 py-1.5 text-xs font-semibold ${activeTab === tabId ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        className="flex flex-wrap gap-2 border-b border-[var(--color-border-subtle)] pb-2"
        role="tablist"
        aria-label="Seções do Simulador"
      >
        <button type="button" role="tab" aria-selected={activeTab === 'feed'} onClick={() => setActiveTab('feed')} className={tabClass('feed')}>
          Receptor &amp; Controle XEQMATE ({signals.length})
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'equipments'} onClick={() => setActiveTab('equipments')} className={tabClass('equipments')}>
          Equipamentos
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'map'} onClick={() => setActiveTab('map')} className={tabClass('map')}>
          Mapa
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'sandbox'} onClick={() => setActiveTab('sandbox')} className={tabClass('sandbox')}>
          Sandbox de Cenários
        </button>
      </div>

      {activeTab === 'feed' && (
        <div className="flex flex-col gap-6">
          <XeqmateClientControlTable accounts={targetAccounts} />
          <XeqmateSignalFeed signals={signals} />
        </div>
      )}
      {activeTab === 'equipments' && (
        <SimulatorEquipmentsTab onSimulateSerial={selectSerialForSandbox} />
      )}
      {activeTab === 'map' && (
        <SimulatorMapTab onSimulateSerial={selectSerialForSandbox} />
      )}
      {activeTab === 'sandbox' && (
        <SignalSimulatorCard
          key={selectedSerial ?? 'default'}
          products={products}
          initialSerialNumber={selectedSerial ?? undefined}
          initialScenario={selectedSerial ? 'REAL' : undefined}
        />
      )}
    </div>
  );
}

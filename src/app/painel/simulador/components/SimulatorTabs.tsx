'use client';

import { useState } from 'react';
import type { SimulatorCatalogOption } from '@/modules/equipment/server/simulator-catalog-read';
import type { SimulatorTargetAccountDto } from '@/modules/equipment/server/xeqmate-simulator-accounts-read';
import { SignalSimulatorCard } from './SignalSimulatorCard';
import { XeqmateClientControlTable } from './XeqmateClientControlTable';
import { XeqmateSignalFeed, type XeqmateFeedEntry } from './XeqmateSignalFeed';

type Props = {
  readonly products: readonly SimulatorCatalogOption[];
  readonly signals: readonly XeqmateFeedEntry[];
  readonly targetAccounts: readonly SimulatorTargetAccountDto[];
  readonly canViewFeed: boolean;
};

export function SimulatorTabs({ products, signals, targetAccounts, canViewFeed }: Props) {
  const [activeTab, setActiveTab] = useState<'feed' | 'sandbox'>(canViewFeed ? 'feed' : 'sandbox');

  if (!canViewFeed) {
    return <SignalSimulatorCard products={products} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2 border-b border-[var(--color-border-subtle)] pb-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'feed'}
          onClick={() => setActiveTab('feed')}
          className={`rounded px-3 py-1.5 text-xs font-semibold ${activeTab === 'feed' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'}`}
        >
          Receptor &amp; Controle XEQMATE ({signals.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sandbox'}
          onClick={() => setActiveTab('sandbox')}
          className={`rounded px-3 py-1.5 text-xs font-semibold ${activeTab === 'sandbox' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]'}`}
        >
          Sandbox de Cenários
        </button>
      </div>

      {activeTab === 'feed' ? (
        <div className="flex flex-col gap-6">
          <XeqmateClientControlTable accounts={targetAccounts} />
          <XeqmateSignalFeed signals={signals} />
        </div>
      ) : (
        <SignalSimulatorCard products={products} />
      )}
    </div>
  );
}

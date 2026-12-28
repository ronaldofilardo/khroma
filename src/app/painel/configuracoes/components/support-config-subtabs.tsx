'use client';

import { useState } from 'react';
import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import {
  SupportConfigSubtabContent,
  type SupportConfigTabKey,
} from './support-config-subtab-content';

export function SupportConfigSubtabs({
  catalog,
  deadlines,
  geolocationPolicy,
}: {
  readonly catalog: CatalogDto;
  readonly deadlines: readonly DeadlineConfigDto[];
  readonly geolocationPolicy: GeolocationPolicyValues;
}) {
  const [activeTab, setActiveTab] = useState<SupportConfigTabKey>('produtos');

  const options: readonly { readonly key: SupportConfigTabKey; readonly label: string; readonly count: number }[] = [
    { key: 'produtos', label: 'Produtos & Serviços', count: catalog.products.length },
    { key: 'empresas', label: 'Empresas Fornecedoras', count: catalog.companies.length },
    { key: 'inadimplencia', label: 'Inadimplência', count: catalog.policies.length },
    { key: 'prazos', label: 'Prazos do fechamento', count: deadlines.length },
    { key: 'geolocalizacao', label: 'Geolocalização', count: Object.keys(geolocationPolicy).length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-[var(--color-border-subtle)] pb-px">
        <nav role="tablist" aria-label="Subabas de Configurações" className="flex gap-1 overflow-x-auto">
          {options.map((option) => {
            const isActive = activeTab === option.key;
            return (
              <button
                key={option.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(option.key)}
                className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-[var(--accent-brand-text)] text-[var(--accent-brand-text)] font-bold'
                    : 'border-transparent text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? 'bg-[var(--accent-brand-subtle)] text-[var(--accent-brand-text)]'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <SupportConfigSubtabContent
        activeTab={activeTab}
        catalog={catalog}
        deadlines={deadlines}
        geolocationPolicy={geolocationPolicy}
      />
    </div>
  );
}

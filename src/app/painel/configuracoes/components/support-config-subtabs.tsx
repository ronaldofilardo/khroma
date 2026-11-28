'use client';

import { useState } from 'react';
import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import { ProductsSection } from '@/app/painel/configuracoes/components/products-section';
import { CompaniesSection } from '@/app/painel/configuracoes/components/companies-section';
import { PolicySection } from '@/app/painel/configuracoes/components/policy-section';

type SubTabKey = 'produtos' | 'empresas' | 'inadimplencia';

interface SubTabOption {
  readonly key: SubTabKey;
  readonly label: string;
  readonly count: number;
}

function SubtabContent({
  activeTab,
  catalog,
}: {
  readonly activeTab: SubTabKey;
  readonly catalog: CatalogDto;
}) {
  if (activeTab === 'produtos') {
    return (
      <ProductsSection
        products={catalog.products}
        companies={catalog.companies}
        links={catalog.links}
        prices={catalog.prices}
        participations={catalog.participations}
      />
    );
  }
  if (activeTab === 'empresas') {
    return (
      <CompaniesSection
        companies={catalog.companies}
        products={catalog.products}
        links={catalog.links}
        participations={catalog.participations}
      />
    );
  }
  return <PolicySection policies={catalog.policies} />;
}

export function SupportConfigSubtabs({ catalog }: { readonly catalog: CatalogDto }) {
  const [activeTab, setActiveTab] = useState<SubTabKey>('produtos');

  const options: readonly SubTabOption[] = [
    { key: 'produtos', label: 'Produtos & Serviços', count: catalog.products.length },
    { key: 'empresas', label: 'Empresas SPE', count: catalog.companies.length },
    { key: 'inadimplencia', label: 'Inadimplência', count: catalog.policies.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-[var(--color-border-subtle)] pb-px">
        <nav
          role="tablist"
          aria-label="Subabas de Configurações"
          className="flex gap-1 overflow-x-auto"
        >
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
                    ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-bold'
                    : 'border-transparent text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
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

      <SubtabContent activeTab={activeTab} catalog={catalog} />
    </div>
  );
}

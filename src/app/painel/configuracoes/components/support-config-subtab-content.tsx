'use client';

import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import { ProductsSection } from '@/app/painel/configuracoes/components/products-section';
import { CompaniesSection } from '@/app/painel/configuracoes/components/companies-section';
import { PolicySection } from '@/app/painel/configuracoes/components/policy-section';
import { DeadlineSection } from '@/app/painel/configuracoes/components/deadline-section';

export type SupportConfigTabKey = 'produtos' | 'empresas' | 'inadimplencia' | 'prazos';

export function SupportConfigSubtabContent({
  activeTab,
  catalog,
  deadlines,
}: {
  readonly activeTab: SupportConfigTabKey;
  readonly catalog: CatalogDto;
  readonly deadlines: readonly DeadlineConfigDto[];
}) {
  if (activeTab === 'produtos') {
    return (
      <ProductsSection
        products={catalog.products}
        companies={catalog.companies}
        links={catalog.links}
        prices={catalog.prices}
        participations={catalog.participations}
        currentComodatoVersion={catalog.currentComodatoVersion}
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
  if (activeTab === 'prazos') {
    return <DeadlineSection deadlines={deadlines} />;
  }
  return <PolicySection policies={catalog.policies} />;
}

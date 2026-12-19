'use client';

import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import { ProductsSection } from '@/app/painel/configuracoes/components/products-section';
import { CompaniesSection } from '@/app/painel/configuracoes/components/companies-section';
import { PolicySection } from '@/app/painel/configuracoes/components/policy-section';
import { DeadlineSection } from '@/app/painel/configuracoes/components/deadline-section';
import { GeolocationPolicySection } from '@/app/painel/configuracoes/components/geolocation-policy-section';

export type SupportConfigTabKey = 'produtos' | 'empresas' | 'inadimplencia' | 'prazos' | 'geolocalizacao';

export function SupportConfigSubtabContent({
  activeTab,
  catalog,
  deadlines,
  geolocationPolicy,
}: {
  readonly activeTab: SupportConfigTabKey;
  readonly catalog: CatalogDto;
  readonly deadlines: readonly DeadlineConfigDto[];
  readonly geolocationPolicy: GeolocationPolicyValues;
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
  if (activeTab === 'geolocalizacao') {
    return <GeolocationPolicySection policy={geolocationPolicy} />;
  }
  return <PolicySection policies={catalog.policies} />;
}

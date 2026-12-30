'use client';

import dynamic from 'next/dynamic';
import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { SupportUserManagementDto } from '@/modules/hierarchy/server/support-user-management-read';
import { ProductsSection } from '@/app/painel/configuracoes/components/products-section';

const SectionSkeleton = () => (
  <div className="h-64 animate-pulse rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]" />
);
const CompaniesSection = dynamic(
  () => import('@/app/painel/configuracoes/components/companies-section').then((mod) => mod.CompaniesSection),
  { loading: SectionSkeleton },
);
const PolicySection = dynamic(
  () => import('@/app/painel/configuracoes/components/policy-section').then((mod) => mod.PolicySection),
  { loading: SectionSkeleton },
);
const DeadlineSection = dynamic(
  () => import('@/app/painel/configuracoes/components/deadline-section').then((mod) => mod.DeadlineSection),
  { loading: SectionSkeleton },
);
const GeolocationPolicySection = dynamic(
  () => import('@/app/painel/configuracoes/components/geolocation-policy-section').then((mod) => mod.GeolocationPolicySection),
  { loading: SectionSkeleton },
);
const SupportUsersSection = dynamic(
  () => import('@/app/painel/configuracoes/components/support-users-section').then((mod) => mod.SupportUsersSection),
  { loading: SectionSkeleton },
);

export type SupportConfigTabKey = 'produtos' | 'empresas' | 'inadimplencia' | 'prazos' | 'geolocalizacao' | 'usuarios';

export function SupportConfigSubtabContent({
  activeTab,
  catalog,
  deadlines,
  geolocationPolicy,
  userManagement,
}: {
  readonly activeTab: SupportConfigTabKey;
  readonly catalog: CatalogDto;
  readonly deadlines: readonly DeadlineConfigDto[];
  readonly geolocationPolicy: GeolocationPolicyValues;
  readonly userManagement: SupportUserManagementDto;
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
  if (activeTab === 'usuarios') {
    return <SupportUsersSection data={userManagement} />;
  }
  return <PolicySection policies={catalog.policies} />;
}

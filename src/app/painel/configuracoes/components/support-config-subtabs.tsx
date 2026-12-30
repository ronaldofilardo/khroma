'use client';

import { useState } from 'react';
import { Tabs } from '@/design-system/primitives/tabs';
import type { CatalogDto } from '@/app/painel/configuracoes/dto';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import type { SupportUserManagementDto } from '@/modules/hierarchy/server/support-user-management-read';
import {
  SupportConfigSubtabContent,
  type SupportConfigTabKey,
} from './support-config-subtab-content';

export function SupportConfigSubtabs({
  catalog,
  deadlines,
  geolocationPolicy,
  userManagement,
}: {
  readonly catalog: CatalogDto;
  readonly deadlines: readonly DeadlineConfigDto[];
  readonly geolocationPolicy: GeolocationPolicyValues;
  readonly userManagement: SupportUserManagementDto;
}) {
  const [activeTab, setActiveTab] = useState<SupportConfigTabKey>('produtos');

  const options = [
    { id: 'produtos' as const, label: 'Produtos & Serviços', count: catalog.products.length },
    { id: 'empresas' as const, label: 'Empresas Fornecedoras', count: catalog.companies.length },
    { id: 'inadimplencia' as const, label: 'Inadimplência', count: catalog.policies.length },
    { id: 'prazos' as const, label: 'Prazos do fechamento', count: deadlines.length },
    { id: 'geolocalizacao' as const, label: 'Geolocalização', count: Object.keys(geolocationPolicy).length },
    { id: 'usuarios' as const, label: 'Usuários', count: userManagement.users.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Tabs
        ariaLabel="Subabas de Configurações"
        variant="underline"
        options={options}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      <SupportConfigSubtabContent
        activeTab={activeTab}
        catalog={catalog}
        deadlines={deadlines}
        geolocationPolicy={geolocationPolicy}
        userManagement={userManagement}
      />
    </div>
  );
}

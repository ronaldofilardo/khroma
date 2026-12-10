'use client';

import { useState } from 'react';
import type { EquipmentItemDto, EquipmentRequestDto } from '../types';
import { isOpenIntegratorRequest } from '@/modules/equipment/domain/integrator-request-filter-rules';
import { useIntegratorEquipmentNavigation } from '../hooks/useIntegratorEquipmentNavigation';
import { IntegratorInTransitCard } from './IntegratorInTransitCard';
import { IntegratorStockCard } from './IntegratorStockCard';
import { IntegratorInstalledCard } from './IntegratorInstalledCard';
import { IntegratorRequestsCard } from './IntegratorRequestsCard';
import { RequestEquipmentModal } from './RequestEquipmentModal';
import { SoftwareLicensingNotice } from './SoftwareLicensingNotice';
import { IntegratorEquipamentosTabs, type IntegratorTabKey } from './IntegratorEquipamentosTabs';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string };
type OptionConsumer = { readonly id: string; readonly name: string };

type ViewProps = {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly hardwareProducts: readonly OptionProduct[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly consumerAccounts?: readonly OptionConsumer[];
  readonly initialTab?: IntegratorTabKey;
  readonly initialRequestCode?: string | null;
};

export function IntegratorEquipamentosView({
  equipmentList, requests, hardwareProducts, routingInfo, consumerAccounts = [], initialTab, initialRequestCode,
}: ViewProps) {
  const {
    activeTab, stockSearchQuery, requestSearchQuery, highlightedRequestCode,
    selectTab, setStockSearchQuery, setRequestSearchQuery, navigateToRequest, navigateToStockByRequest,
  } = useIntegratorEquipmentNavigation({ initialTab, initialRequestCode });
  const [isModalOpen, setIsModalOpen] = useState(false);

  const inTransitCount = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_INTEGRADOR').length;
  const stockCount = equipmentList.filter((equipment) => equipment.status === 'CONSIGNADO_INTEGRADOR').length;
  const installedCount = equipmentList.filter((equipment) =>
    ['INSTALADO', 'RMA_DEFEITO', 'BAIXADO'].includes(equipment.status),
  ).length;
  const pendingRequestsCount = requests.filter((req) => isOpenIntegratorRequest(req)).length;

  return (
    <div className="flex flex-col gap-6">
      <IntegratorEquipamentosTabs
        activeTab={activeTab}
        onSelectTab={selectTab}
        inTransitCount={inTransitCount}
        stockCount={stockCount}
        installedCount={installedCount}
        requestsCount={requests.length}
        pendingRequestsCount={pendingRequestsCount}
      />

      {activeTab === 'transito' && <IntegratorInTransitCard equipmentList={equipmentList} />}
      {activeTab === 'estoque' && (
        <IntegratorStockCard
          equipmentList={equipmentList}
          searchQuery={stockSearchQuery}
          onSearchChange={setStockSearchQuery}
          onNavigateToRequest={navigateToRequest}
          onOpenModal={() => setIsModalOpen(true)}
        />
      )}
      {activeTab === 'instalados' && <IntegratorInstalledCard equipmentList={equipmentList} />}
      {activeTab === 'solicitacoes' && (
        <div className="flex flex-col gap-4">
          <SoftwareLicensingNotice />
          <IntegratorRequestsCard
            requests={requests}
            routingInfo={routingInfo}
            searchQuery={requestSearchQuery}
            onSearchChange={setRequestSearchQuery}
            highlightedRequestCode={highlightedRequestCode}
            onNavigateToStock={navigateToStockByRequest}
            onOpenModal={() => setIsModalOpen(true)}
          />
        </div>
      )}

      {isModalOpen && (
        <RequestEquipmentModal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          hardwareProducts={hardwareProducts}
          consumerAccounts={consumerAccounts}
          routingInfo={routingInfo}
        />
      )}
    </div>
  );
}

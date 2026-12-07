'use client';

import { useState } from 'react';
import type { EquipmentItemDto, EquipmentRequestDto } from '../types';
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
};

export function IntegratorEquipamentosView({
  equipmentList,
  requests,
  hardwareProducts,
  routingInfo,
  consumerAccounts = [],
}: ViewProps) {
  const [activeTab, setActiveTab] = useState<IntegratorTabKey>('transito');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const inTransitCount = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_INTEGRADOR').length;
  const stockCount = equipmentList.filter((equipment) => equipment.status === 'CONSIGNADO_INTEGRADOR' && !equipment.currentConsumerAccount).length;
  const installedCount = equipmentList.filter(
    (equipment) => equipment.status === 'INSTALADO' || Boolean(equipment.currentConsumerAccount),
  ).length;
  const pendingRequestsCount = requests.filter((req) => req.status === 'PENDENTE').length;

  return (
    <div className="flex flex-col gap-6">
      <IntegratorEquipamentosTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        inTransitCount={inTransitCount}
        stockCount={stockCount}
        installedCount={installedCount}
        requestsCount={requests.length}
        pendingRequestsCount={pendingRequestsCount}
      />

      {activeTab === 'transito' && <IntegratorInTransitCard equipmentList={equipmentList} />}
      {activeTab === 'estoque' && <IntegratorStockCard equipmentList={equipmentList} />}
      {activeTab === 'instalados' && <IntegratorInstalledCard equipmentList={equipmentList} />}
      {activeTab === 'solicitacoes' && (
        <div className="flex flex-col gap-4">
          <SoftwareLicensingNotice />
          <IntegratorRequestsCard
            requests={requests}
            routingInfo={routingInfo}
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

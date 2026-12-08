'use client';

import { useState } from 'react';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { InTransitSection } from './InTransitSection';
import { ReadyStockSection } from './ReadyStockSection';
import { FieldStockSection } from './FieldStockSection';
import { DistributorRequestsCard } from './DistributorRequestsCard';
import { DistributorMyRequestsCard } from './DistributorMyRequestsCard';
import { DistributorRequestSuporteModal, type InitialRequestData } from './DistributorRequestSuporteModal';
import { DistributorTabs, type DistributorTabKey } from './DistributorTabs';
import { AssembleKitCard } from './AssembleKitCard';

type ViewProps = {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly receivedRequests: readonly EquipmentRequestDto[];
  readonly sentRequests: readonly EquipmentRequestDto[];
  readonly hardwareProducts: readonly { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null }[];
};

export function DistributorView({
  equipmentList,
  integrators,
  receivedRequests,
  sentRequests,
  hardwareProducts,
}: ViewProps) {
  const [activeTab, setActiveTab] = useState<DistributorTabKey>('transito');
  const [isSuporteModalOpen, setIsSuporteModalOpen] = useState(false);
  const [suporteInitialData, setSuporteInitialData] = useState<InitialRequestData | null>(null);

  const inTransitCount = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_GESTOR').length;
  const readyStockCount = equipmentList.filter((equipment) => equipment.status === 'ESTOQUE_GESTOR').length;
  const fieldStockCount = equipmentList.filter(
    (equipment) => equipment.status === 'CONSIGNADO_INTEGRADOR' || equipment.status === 'INSTALADO',
  ).length;
  const pendingRequestsCount = receivedRequests.filter((req) => req.status === 'PENDENTE').length;

  const handleEscalateToSuporte = (target: EquipmentRequestDto, missingQuantity?: number) => {
    setSuporteInitialData({
      originRequestId: target.id,
      productId: target.product.id,
      quantity: missingQuantity ?? target.quantity,
      notes: `Remessa para atender solicitação do integrador ${target.requesterOrg?.name ?? 'Integrador'}`,
    });
    setIsSuporteModalOpen(true);
  };

  const handleOpenNewSuporteRequest = () => {
    setSuporteInitialData(null);
    setIsSuporteModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <DistributorTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        inTransitCount={inTransitCount}
        readyStockCount={readyStockCount}
        fieldStockCount={fieldStockCount}
        pendingRequestsCount={pendingRequestsCount}
      />

      {activeTab === 'transito' && <InTransitSection equipmentList={equipmentList} />}

      {activeTab === 'estoque' && (
        <div className="flex flex-col gap-6">
          <AssembleKitCard
            readyStock={equipmentList.filter((eq) => eq.status === 'ESTOQUE_GESTOR')}
            integrators={integrators}
          />
          <ReadyStockSection
            equipmentList={equipmentList}
            integrators={integrators}
            pendingRequests={receivedRequests.filter((req) => req.status === 'PENDENTE')}
          />
        </div>
      )}

      {activeTab === 'campo' && <FieldStockSection equipmentList={equipmentList} />}

      {activeTab === 'solicitacoes' && (
        <div className="flex flex-col gap-6">
          <DistributorRequestsCard
            requests={receivedRequests}
            readyStock={equipmentList.filter((equipment) => equipment.status === 'ESTOQUE_GESTOR')}
            integrators={integrators}
            onOpenRequestSuporte={handleEscalateToSuporte}
          />
          <DistributorMyRequestsCard
            myRequests={sentRequests}
            onOpenNewRequest={handleOpenNewSuporteRequest}
          />
        </div>
      )}

      {isSuporteModalOpen && (
        <DistributorRequestSuporteModal
          isOpen={true}
          onClose={() => setIsSuporteModalOpen(false)}
          products={hardwareProducts}
          initialData={suporteInitialData}
        />
      )}
    </div>
  );
}

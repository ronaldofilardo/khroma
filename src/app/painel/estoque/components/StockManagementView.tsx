'use client';

import { useState } from 'react';
import { CreateBatchModal } from './CreateBatchModal';
import { BatchesListCard } from './BatchesListCard';
import { DispatchToDistributorCard } from './DispatchToDistributorCard';
import { CentralInventoryTable } from './CentralInventoryTable';
import { SuporteRequestsCard } from './SuporteRequestsCard';
import { StockManagementTabs, type StockTabKey } from './StockManagementTabs';
import type { BatchItemDto, OptionDto, StockInventoryItemDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import {
  groupPendingDistributorRequests,
  isDirectIntegratorRequest,
} from '@/modules/equipment/domain/distributor-dispatch-rules';

export function StockManagementView({
  batches,
  inventory,
  suppliers,
  products,
  distributors,
  requests,
}: {
  readonly batches: readonly BatchItemDto[];
  readonly inventory: readonly StockInventoryItemDto[];
  readonly suppliers: readonly OptionDto[];
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests: readonly EquipmentRequestDto[];
}) {
  const [activeTab, setActiveTab] = useState<StockTabKey>('lotes');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const distributorGroups = groupPendingDistributorRequests(requests, inventory);
  const distributorPendingCount = distributorGroups.reduce((sum, group) => sum + group.orders.length, 0);
  const supportTabRequests = requests.filter(
    (req) => isDirectIntegratorRequest(req) || req.status !== 'PENDENTE' || req.isKit,
  );
  const pendingRequestsCount = supportTabRequests.filter((req) => req.status === 'PENDENTE').length;

  return (
    <div className="flex flex-col gap-6">
      {isModalOpen && (
        <CreateBatchModal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          suppliers={suppliers}
          products={products}
        />
      )}

      <StockManagementTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        batchesCount={batches.length}
        distributorPendingCount={distributorPendingCount}
        inventoryCount={inventory.length}
        pendingRequestsCount={pendingRequestsCount}
      />

      {activeTab === 'lotes' && (
        <BatchesListCard
          batches={batches}
          products={products}
          onOpenCreateModal={() => setIsModalOpen(true)}
        />
      )}

      {activeTab === 'despacho' && (
        <DispatchToDistributorCard
          inventory={inventory}
          distributors={distributors}
          requests={requests}
        />
      )}

      {activeTab === 'inventario' && (
        <CentralInventoryTable inventory={inventory} />
      )}

      {activeTab === 'solicitacoes' && (
        <SuporteRequestsCard requests={supportTabRequests} inventory={inventory} />
      )}
    </div>
  );
}

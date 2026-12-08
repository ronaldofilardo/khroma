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

  const availableCount = inventory.filter((record) => record.status === 'EM_ESTOQUE').length;
  const pendingRequestsCount = requests.filter((req) => req.status === 'PENDENTE').length;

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
        availableCount={availableCount}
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
        />
      )}

      {activeTab === 'inventario' && (
        <CentralInventoryTable inventory={inventory} />
      )}

      {activeTab === 'solicitacoes' && (
        <SuporteRequestsCard requests={requests} inventory={inventory} />
      )}
    </div>
  );
}

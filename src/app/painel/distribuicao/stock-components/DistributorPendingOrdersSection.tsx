'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { DistributorDispatchGroup } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../stock-types';
import { BatchDispatchGroupCard } from './BatchDispatchGroupCard';

export function DistributorPendingOrdersSection({
  groups,
  incomingByProduct,
  onStockMutated,
  onOpenDemandTab,
}: {
  readonly groups: readonly DistributorDispatchGroup<EquipmentRequestDto, StockInventoryItemDto>[];
  readonly incomingByProduct?: Readonly<Record<string, number>>;
  readonly onStockMutated?: () => void;
  readonly onOpenDemandTab?: () => void;
}) {
  if (groups.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-4 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum pedido pendente de Gestor Distribuidor aguardando associação de número de série.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <BatchDispatchGroupCard
          key={group.distributorId}
          group={group}
          incomingByProduct={incomingByProduct}
          onStockMutated={onStockMutated}
          onOpenDemandTab={onOpenDemandTab}
        />
      ))}
    </div>
  );
}

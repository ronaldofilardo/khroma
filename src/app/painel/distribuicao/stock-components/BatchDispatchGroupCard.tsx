'use client';

import { useMemo, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { DistributorDispatchGroup } from '@/modules/equipment/domain/distributor-dispatch-rules';
import { groupDistributorOrdersByProduct } from '@/modules/equipment/domain/distributor-product-group-rules';
import type { StockInventoryItemDto } from '../stock-types';
import { BatchDispatchSelectionBar } from './BatchDispatchSelectionBar';
import { DistributorProductDispatchCard } from './DistributorProductDispatchCard';
import { useBatchDispatchSelection } from './useBatchDispatchSelection';

export function BatchDispatchGroupCard({
  group,
  incomingByProduct,
  onStockMutated,
  onOpenDemandTab,
}: {
  readonly group: DistributorDispatchGroup<EquipmentRequestDto, StockInventoryItemDto>;
  readonly incomingByProduct?: Readonly<Record<string, number>>;
  readonly onStockMutated?: () => void;
  readonly onOpenDemandTab?: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const { serialsByRequest, checkedIds, toggleSerial, toggleBatchCheck, getClaimedByOthers, batchEntries } =
    useBatchDispatchSelection(group.orders);
  const productClusters = useMemo(() => groupDistributorOrdersByProduct(group.orders), [group.orders]);

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button" onClick={() => setExpanded((prev) => !prev)} aria-expanded={expanded}
          className="flex items-center gap-2 text-left text-sm font-bold text-[var(--color-text-primary)] hover:underline"
        >
          <svg className={`h-3 w-3 shrink-0 text-[var(--color-text-muted)] transition-transform ${expanded ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          <span>{group.distributorName}</span>
        </button>
        <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-info-text)]">
          {productClusters.length} produto(s) · {group.orders.length} pedido(s) · {group.totalUnits} un
        </span>
      </div>

      {expanded && (
        <>
          <BatchDispatchSelectionBar distributorId={group.distributorId} entries={batchEntries} onDispatched={onStockMutated} />
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {productClusters.map((cluster) => (
              <DistributorProductDispatchCard
                key={cluster.productId}
                cluster={cluster}
                serialsByRequest={serialsByRequest}
                checkedIds={checkedIds}
                incomingCount={incomingByProduct?.[cluster.productId] ?? 0}
                getClaimedByOthers={getClaimedByOthers}
                onToggleBatch={toggleBatchCheck}
                onToggleSerial={toggleSerial}
                onStockMutated={onStockMutated}
                onOpenDemandTab={onOpenDemandTab}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

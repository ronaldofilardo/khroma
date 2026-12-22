'use client';

import { useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ProductDispatchCluster } from '@/modules/equipment/domain/distributor-product-group-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { StockInventoryItemDto } from '../stock-types';
import { DistributorOrderDispatchRow } from './DistributorOrderDispatchRow';

type Props = {
  readonly cluster: ProductDispatchCluster<EquipmentRequestDto, StockInventoryItemDto>;
  readonly serialsByRequest: Readonly<Record<string, readonly string[]>>;
  readonly checkedIds: Readonly<Record<string, boolean>>;
  readonly incomingCount: number;
  readonly getClaimedByOthers: (requestId: string) => ReadonlySet<string>;
  readonly onToggleBatch: (requestId: string) => void;
  readonly onToggleSerial: (requestId: string, serial: string, max: number) => void;
  readonly onStockMutated?: () => void;
  readonly onOpenDemandTab?: () => void;
};

function resolveEmptyNotice(reservedElsewhere: number, incomingCount: number): string {
  if (reservedElsewhere > 0) return `0 livres · ${reservedElsewhere} un reservada(s) para outro(s) pedido(s).`;
  if (incomingCount > 0) return `0 no estoque central · ${incomingCount} un a caminho.`;
  return 'Sem estoque central (0 un).';
}

export function DistributorProductDispatchCard({
  cluster, serialsByRequest, checkedIds, incomingCount,
  getClaimedByOthers, onToggleBatch, onToggleSerial, onStockMutated, onOpenDemandTab,
}: Props) {
  const [expandedAdjust, setExpandedAdjust] = useState(false);
  const selectable = cluster.orders.filter((order) => order.availableStock.length > 0);
  const selectedCount = selectable.filter((order) => checkedIds[order.request.id]).length;
  const allSelected = selectable.length > 0 && selectedCount === selectable.length;
  const freeCount = Math.max(0, cluster.availablePool.length - cluster.totalReservedForCluster);
  const toggleAll = () => selectable.forEach((order) => {
    if (Boolean(checkedIds[order.request.id]) === allSelected) onToggleBatch(order.request.id);
  });

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 flex flex-col justify-between gap-2.5">
      <div className="flex flex-col gap-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <input type="checkbox" aria-label={`Selecionar todos de ${cluster.productName}`} checked={allSelected} disabled={selectable.length === 0} onChange={toggleAll} className="mt-0.5 shrink-0 rounded text-[var(--status-info-text)]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--color-text-primary)]" title={`${cluster.productCode} — ${cluster.productName}`}>{cluster.productCode} — {cluster.productName}</p>
              <p className="text-[10px] text-[var(--color-text-secondary)] tabular-nums">{cluster.totalReservedForCluster} res. · {freeCount} livre(s) · {selectedCount}/{cluster.orders.length} sel.</p>
            </div>
          </div>
          <span className="shrink-0 rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-info-text)] tabular-nums">{cluster.orders.length} ped. · {cluster.totalRemaining} un</span>
        </div>

        {cluster.availablePool.length === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2.5 py-1.5 text-[11px] text-[var(--status-pending-text)]">
            <span>{resolveEmptyNotice(cluster.reservedElsewhereCount, incomingCount)}</span>
            {onOpenDemandTab && <button type="button" onClick={onOpenDemandTab} className="shrink-0 font-bold underline hover:opacity-80">Ver em Demanda &amp; Compras</button>}
          </div>
        )}

        <div className="flex flex-col gap-1 border-t border-[var(--color-border-subtle)] pt-2">
          {cluster.orders.map((order) => {
            const serials = serialsByRequest[order.request.id] ?? order.suggestedSerials;
            return (
              <div key={order.request.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 min-w-0">
                  <input type="checkbox" aria-label={`Incluir ${order.request.requestCode}`} checked={Boolean(checkedIds[order.request.id])} disabled={order.availableStock.length === 0} onChange={() => onToggleBatch(order.request.id)} className="h-3 w-3 shrink-0 rounded" />
                  <RequestCodeBadge code={order.request.requestCode} originCode={order.request.originRequest?.requestCode} />
                </span>
                <span className="truncate font-mono text-[10px] font-semibold text-[var(--status-active-text)]">{serials.length > 0 ? serials.map((sn) => `★ ${sn}`).join(', ') : `${order.remaining} un pendente`}</span>
              </div>
            );
          })}
        </div>

        {expandedAdjust && (
          <div className="flex flex-col gap-2 border-t border-[var(--color-border-subtle)] pt-2">
            {cluster.orders.map((order) => (
              <DistributorOrderDispatchRow
                key={`${order.request.id}-${order.remaining}`} order={order}
                selectedSerials={serialsByRequest[order.request.id]} claimedByOthers={getClaimedByOthers(order.request.id)}
                isBatchChecked={Boolean(checkedIds[order.request.id])} onToggleBatch={() => onToggleBatch(order.request.id)}
                onToggleSerial={(serial) => onToggleSerial(order.request.id, serial, order.remaining)}
                onStockMutated={onStockMutated} onOpenDemandTab={onOpenDemandTab}
              />
            ))}
          </div>
        )}
      </div>

      <button type="button" onClick={() => setExpandedAdjust((prev) => !prev)} aria-expanded={expandedAdjust} className="self-start text-[11px] font-semibold text-[var(--status-info-text)] hover:underline">
        {expandedAdjust ? 'Ocultar ajustes' : 'Ajustar seriais / recusar'}
      </button>
    </div>
  );
}

'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { DistributorDispatchGroup } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../types';
import { BatchDispatchSelectionBar } from './BatchDispatchSelectionBar';
import { DistributorOrderDispatchRow } from './DistributorOrderDispatchRow';
import { useBatchDispatchSelection } from './useBatchDispatchSelection';

export function BatchDispatchGroupCard({
  group,
}: {
  readonly group: DistributorDispatchGroup<EquipmentRequestDto, StockInventoryItemDto>;
}) {
  const { serialsByRequest, checkedIds, toggleSerial, toggleBatchCheck, getClaimedByOthers, batchEntries } =
    useBatchDispatchSelection(group.orders);

  const boletoEntries = group.orders
    .filter(
      (order) =>
        checkedIds[order.request.id] &&
        (serialsByRequest[order.request.id]?.length ?? 0) > 0 &&
        (order.request.originRequestId != null || order.request.requesterOrg?.isDistributor === false),
    )
    .map((order) => ({
      requestId: order.request.id,
      requestCode: order.request.requestCode,
      productLabel: `${order.request.product.code} — ${order.request.product.name}`,
      serialNumbers: serialsByRequest[order.request.id] ?? [],
    }));

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{group.distributorName}</h3>
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Confirme os números de série puxados do estoque central para envio individual ou em lote ao distribuidor.
          </p>
        </div>
        <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          {group.orders.length} pedido(s) pendente(s) · {group.totalUnits} un
        </span>
      </div>

      <BatchDispatchSelectionBar
        distributorId={group.distributorId}
        entries={batchEntries}
        boletoEntries={boletoEntries}
      />

      <div className="flex flex-col gap-3">
        {group.orders.map((order) => (
          <DistributorOrderDispatchRow
            key={`${order.request.id}-${order.remaining}`}
            order={order}
            selectedSerials={serialsByRequest[order.request.id]}
            claimedByOthers={getClaimedByOthers(order.request.id)}
            isBatchChecked={Boolean(checkedIds[order.request.id])}
            onToggleBatch={() => toggleBatchCheck(order.request.id)}
            onToggleSerial={(serial) => toggleSerial(order.request.id, serial, order.remaining)}
          />
        ))}
      </div>
    </div>
  );
}

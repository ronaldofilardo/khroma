'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { DistributorDispatchGroup } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../types';
import { DistributorOrderDispatchRow } from './DistributorOrderDispatchRow';

export function DistributorPendingOrdersSection({
  groups,
}: {
  readonly groups: readonly DistributorDispatchGroup<EquipmentRequestDto, StockInventoryItemDto>[];
}) {
  if (groups.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum pedido pendente de Gestor Distribuidor aguardando associação de número de série.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div
          key={group.distributorId}
          className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                {group.distributorName}
              </h3>
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                Confirme os números de série puxados do estoque central para envio ao distribuidor.
              </p>
            </div>
            <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-300">
              {group.orders.length} pedido(s) pendente(s) · {group.totalUnits} un
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {group.orders.map((order) => (
              <DistributorOrderDispatchRow
                key={`${order.request.id}-${order.remaining}`}
                order={order}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

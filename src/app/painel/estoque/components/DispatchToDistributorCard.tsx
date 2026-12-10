'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { groupPendingDistributorRequests } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { OptionDto, StockInventoryItemDto } from '../types';
import { DistributorPendingOrdersSection } from './DistributorPendingOrdersSection';
import { ManualDistributorDispatchForm } from './ManualDistributorDispatchForm';

export function DispatchToDistributorCard({
  inventory,
  distributors,
  requests,
}: {
  readonly inventory: readonly StockInventoryItemDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests: readonly EquipmentRequestDto[];
}) {
  const groups = groupPendingDistributorRequests(requests, inventory);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm flex flex-col gap-5">
      <div>
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">
          2. Despacho p/ Distribuidores
        </h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Solicitações pendentes agrupadas por Gestor Distribuidor com os números de série puxados do estoque central para confirmação e envio.
        </p>
      </div>

      <DistributorPendingOrdersSection groups={groups} />
      <ManualDistributorDispatchForm inventory={inventory} distributors={distributors} requests={requests} />
    </section>
  );
}

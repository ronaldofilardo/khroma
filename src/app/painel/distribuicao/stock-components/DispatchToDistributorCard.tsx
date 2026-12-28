'use client';

import { useMemo } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { groupPendingDistributorRequests } from '@/modules/equipment/domain/distributor-dispatch-rules';
import { ComodatoBoletosTable } from '@/app/painel/faturamento/comodato-boletos-table';
import type { OptionDto, StockInventoryItemDto } from '../stock-types';
import { DistributorPendingOrdersSection } from './DistributorPendingOrdersSection';
import { ManualDistributorDispatchForm } from './ManualDistributorDispatchForm';
import { Heading } from '@/design-system/typography/heading';

export function DispatchToDistributorCard({
  inventory,
  distributors,
  requests,
  comodatoBoletos = [],
  distributorHeldStock,
  incomingByProduct,
  onStockMutated,
  onOpenDemandTab,
}: {
  readonly inventory: readonly StockInventoryItemDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly comodatoBoletos?: readonly ScopedComodatoRowDto[];
  readonly distributorHeldStock?: Readonly<Record<string, number>>;
  readonly incomingByProduct?: Readonly<Record<string, number>>;
  readonly onStockMutated?: () => void;
  readonly onOpenDemandTab?: () => void;
}) {
  const groups = useMemo(
    () => groupPendingDistributorRequests(requests, inventory),
    [requests, inventory],
  );

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 flex flex-col gap-3.5">
      <div>
        <Heading as="h2" variant="section" className="font-bold">
          Despacho p/ Distribuidores & Boletos de Comodato
        </Heading>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Solicitações pendentes agrupadas por Gestor Distribuidor com os números de série puxados do estoque central para confirmação e envio.
        </p>
      </div>

      <ComodatoBoletosTable rows={comodatoBoletos} onMutated={onStockMutated} />
      <DistributorPendingOrdersSection groups={groups} incomingByProduct={incomingByProduct} onStockMutated={onStockMutated} onOpenDemandTab={onOpenDemandTab} />
      <ManualDistributorDispatchForm
        inventory={inventory}
        distributors={distributors}
        requests={requests}
        distributorHeldStock={distributorHeldStock}
      />
    </section>
  );
}

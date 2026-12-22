'use client';

import { useMemo, useState } from 'react';
import { buildEnrichedDistributorOptions } from '@/modules/equipment/domain/distributor-option-summary';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { OptionDto, StockInventoryItemDto } from '../stock-types';
import { ManualDispatchOrderLookup } from './ManualDispatchOrderLookup';
import { ManualDistributorDirectForm } from './ManualDistributorDirectForm';

export function ManualDistributorDispatchForm({
  inventory,
  distributors,
  requests = [],
  distributorHeldStock,
}: {
  readonly inventory: readonly StockInventoryItemDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests?: readonly EquipmentRequestDto[];
  readonly distributorHeldStock?: Readonly<Record<string, number>>;
}) {
  const centralUnits = useMemo(
    () => inventory.filter((record) => record.status === 'EM_ESTOQUE' && !record.parentInventoryId),
    [inventory],
  );
  const [dispatchMode, setDispatchMode] = useState<'ORDER' | 'MANUAL'>('ORDER');
  const distributorOptions = useMemo(
    () => buildEnrichedDistributorOptions(distributors, requests, inventory, distributorHeldStock),
    [distributors, requests, inventory, distributorHeldStock],
  );

  return (
    <details className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
      <summary className="cursor-pointer text-xs font-bold text-[var(--color-text-primary)] select-none">
        Despacho rápido por Nº de Pedido ou avulso p/ Gestor — {centralUnits.length} unidade(s) em estoque central
      </summary>
      <div className="mt-4 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Modo de despacho">
          <button
            type="button"
            onClick={() => setDispatchMode('ORDER')}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              dispatchMode === 'ORDER' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
            }`}
          >
            Por Nº de Pedido (Gestor / Integrador)
          </button>
          <button
            type="button"
            onClick={() => setDispatchMode('MANUAL')}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              dispatchMode === 'MANUAL' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
            }`}
          >
            Avulso sem Pedido (Somente Gestor)
          </button>
        </div>

        {dispatchMode === 'ORDER' ? (
          <ManualDispatchOrderLookup requests={requests} centralUnits={centralUnits} />
        ) : (
          <ManualDistributorDirectForm centralUnits={centralUnits} distributorOptions={distributorOptions} />
        )}
      </div>
    </details>
  );
}

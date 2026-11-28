'use client';

import { INPUT_CLASS } from '@/design-system/tokens/input';

export type InventoryFilters = {
  readonly search: string;
  readonly status: 'ALL' | 'LIGADO' | 'DESLIGADO';
  readonly gps: 'ALL' | 'WITH_GPS' | 'PENDING_GPS';
};

export function InventoryFilterBar({
  filters,
  onChange,
}: {
  readonly filters: InventoryFilters;
  readonly onChange: (updated: InventoryFilters) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] p-3">
      <div className="flex-1">
        <input
          type="search"
          placeholder="Buscar por S/N, Produto, Código ou Consumidor..."
          value={filters.search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status: event.target.value as InventoryFilters['status'],
            })
          }
          className={`${INPUT_CLASS} sm:w-40`}
        >
          <option value="ALL">Status: Todos</option>
          <option value="LIGADO">Ativo (Ligado)</option>
          <option value="DESLIGADO">Inativo (Desligado)</option>
        </select>

        <select
          value={filters.gps}
          onChange={(event) =>
            onChange({
              ...filters,
              gps: event.target.value as InventoryFilters['gps'],
            })
          }
          className={`${INPUT_CLASS} sm:w-44`}
        >
          <option value="ALL">GPS: Todos</option>
          <option value="WITH_GPS">Com GPS Registrado</option>
          <option value="PENDING_GPS">Aguardando GPS</option>
        </select>
      </div>
    </div>
  );
}

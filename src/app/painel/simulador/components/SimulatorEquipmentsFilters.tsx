'use client';

import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import type { ActivationStateValue, StockLocationPrecision } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { SimulatorEquipmentsQuery } from '../hooks/useSimulatorEquipments';
import { ACTIVATION_STATUS_OPTIONS, EQUIPMENT_STATUS_OPTIONS, LOCATION_PRECISION_OPTIONS } from './simulator-equipment-labels';
import { Label } from '@/design-system/typography/label';

type Props = {
  readonly query: SimulatorEquipmentsQuery;
  readonly searchDraft: string;
  readonly isLoading: boolean;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onUpdateQuery: (patch: Partial<SimulatorEquipmentsQuery>) => void;
  readonly onClearFilters: () => void;
  readonly onRefresh: () => void;
};

type SelectOption = { readonly value: string; readonly label: string };

const CONTROL_CLASS =
  'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]';

function FilterFieldSelect({ id, label, emptyLabel, value, options, onChange }: {
  readonly id: string;
  readonly label: string;
  readonly emptyLabel: string;
  readonly value: string;
  readonly options: readonly SelectOption[];
  readonly onChange: (nextValue: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} size="xs" weight="semibold" className="text-[var(--color-text-secondary)]">{label}</Label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={CONTROL_CLASS}>
        <option value="">{emptyLabel}</option>
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
    </div>
  );
}

export function SimulatorEquipmentsFilters({
  query, searchDraft, isLoading, hasActiveFilters, onSearchChange, onUpdateQuery, onClearFilters, onRefresh,
}: Props) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
      <div className="flex min-w-[200px] flex-1 flex-col gap-1">
        <Label htmlFor="sim-equip-search" size="xs" weight="semibold" className="text-[var(--color-text-secondary)]">
          Buscar por série (S/N)
        </Label>
        <input
          id="sim-equip-search"
          type="search"
          value={searchDraft}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Ex.: TOT-2026-0042"
          className={`${CONTROL_CLASS} font-mono`}
        />
      </div>

      <FilterFieldSelect
        id="sim-equip-status" label="Status do equipamento" emptyLabel="Todos os status"
        value={query.inventoryStatus ?? ''} options={EQUIPMENT_STATUS_OPTIONS}
        onChange={(val) => onUpdateQuery({ inventoryStatus: (val || undefined) as EquipmentStatus | undefined })}
      />
      <FilterFieldSelect
        id="sim-equip-license" label="Status da licença" emptyLabel="Todas as licenças"
        value={query.activationStatus ?? ''} options={ACTIVATION_STATUS_OPTIONS}
        onChange={(val) => onUpdateQuery({ activationStatus: (val || undefined) as ActivationStateValue | undefined })}
      />
      <FilterFieldSelect
        id="sim-equip-location" label="Localização" emptyLabel="Todas"
        value={query.locationPrecision ?? ''} options={LOCATION_PRECISION_OPTIONS}
        onChange={(val) => onUpdateQuery({ locationPrecision: (val || undefined) as StockLocationPrecision | undefined })}
      />

      <div className="flex items-center gap-2">
        <button
          type="button" onClick={onRefresh} disabled={isLoading} aria-busy={isLoading}
          className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--surface-card)] disabled:opacity-60"
        >
          {isLoading ? 'Atualizando...' : 'Atualizar'}
        </button>
        {hasActiveFilters && (
          <button
            type="button" onClick={onClearFilters}
            className="rounded px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]"
          >
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}

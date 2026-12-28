'use client';

import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import type { MapLocationScope, MapOrgOption, MapPrecisionFilter } from '@/modules/equipment/domain/equipment-map-types';
import type { ActivationStateValue } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { EquipmentMapQueryInput } from '@/modules/equipment/equipment-map-schemas';
import { ACTIVATION_STATUS_OPTIONS, EQUIPMENT_STATUS_OPTIONS } from './simulator-equipment-labels';
import { MAP_LOCATION_SCOPE_OPTIONS, MAP_PRECISION_OPTIONS } from './simulator-map-labels';
import { Label } from '@/design-system/typography/label';

type Props = {
  readonly query: EquipmentMapQueryInput;
  readonly searchDraft: string;
  readonly distributors: readonly MapOrgOption[];
  readonly integrators: readonly MapOrgOption[];
  readonly isLoading: boolean;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (nextVal: string) => void;
  readonly onUpdateQuery: (patch: Partial<EquipmentMapQueryInput>) => void;
  readonly onClearFilters: () => void;
  readonly onRefresh: () => void;
};

type SelectOption = { readonly value: string; readonly label: string };
const FIELD_CLASS = 'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]';

function MapSelectField({ id, label, emptyLabel, value, options, onChange }: {
  readonly id: string; readonly label: string; readonly emptyLabel: string;
  readonly value: string; readonly options: readonly SelectOption[]; readonly onChange: (nextVal: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} size="xs" weight="semibold" className="text-[var(--color-text-secondary)]">{label}</Label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={FIELD_CLASS}>
        <option value="">{emptyLabel}</option>
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
    </div>
  );
}

export function SimulatorMapFilters({
  query, searchDraft, distributors, integrators, isLoading, hasActiveFilters,
  onSearchChange, onUpdateQuery, onClearFilters, onRefresh,
}: Props) {
  const visibleIntegrators = query.distributorId
    ? integrators.filter((org) => org.managerId === query.distributorId)
    : integrators;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-[200px] flex-1 flex-col gap-1">
          <Label htmlFor="sim-map-search" size="xs" weight="semibold" className="text-[var(--color-text-secondary)]">Buscar série, cliente ou parceiro</Label>
          <input
            id="sim-map-search" type="search" value={searchDraft} onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Ex.: TOT-2026 ou nome" className={`${FIELD_CLASS} font-mono`}
          />
        </div>
        <MapSelectField
          id="sim-map-scope" label="Tipo de local" emptyLabel="Todos"
          value={query.locationKind === 'ALL' ? '' : query.locationKind}
          options={MAP_LOCATION_SCOPE_OPTIONS.filter((opt) => opt.value !== 'ALL')}
          onChange={(val) => onUpdateQuery({ locationKind: (val || 'ALL') as MapLocationScope })}
        />
        <MapSelectField
          id="sim-map-dist" label="Gestor" emptyLabel="Todos os gestores" value={query.distributorId ?? ''}
          options={distributors.map((org) => ({ value: org.id, label: org.name }))}
          onChange={(val) => onUpdateQuery({ distributorId: val || undefined })}
        />
        <MapSelectField
          id="sim-map-int" label="Integrador" emptyLabel="Todos os integradores" value={query.integratorId ?? ''}
          options={visibleIntegrators.map((org) => ({ value: org.id, label: org.name }))}
          onChange={(val) => onUpdateQuery({ integratorId: val || undefined })}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <MapSelectField
          id="sim-map-status" label="Status do equipamento" emptyLabel="Todos os status" value={query.inventoryStatus ?? ''}
          options={EQUIPMENT_STATUS_OPTIONS} onChange={(val) => onUpdateQuery({ inventoryStatus: (val || undefined) as EquipmentStatus | undefined })}
        />
        <MapSelectField
          id="sim-map-license" label="Status da licença" emptyLabel="Todas as licenças" value={query.activationStatus ?? ''}
          options={ACTIVATION_STATUS_OPTIONS} onChange={(val) => onUpdateQuery({ activationStatus: (val || undefined) as ActivationStateValue | undefined })}
        />
        <MapSelectField
          id="sim-map-precision" label="Precisão" emptyLabel="GPS e CEP" value={query.locationPrecision ?? ''}
          options={MAP_PRECISION_OPTIONS} onChange={(val) => onUpdateQuery({ locationPrecision: (val || undefined) as MapPrecisionFilter | undefined })}
        />
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={onRefresh} disabled={isLoading} aria-busy={isLoading} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--surface-card)] disabled:opacity-60">
            {isLoading ? 'Atualizando...' : 'Atualizar'}
          </button>
          {hasActiveFilters && (
            <button type="button" onClick={onClearFilters} className="rounded px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]">
              Limpar filtros
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

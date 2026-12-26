'use client';

import { useMemo, useState } from 'react';
import type {
  ConsolidatedEquipmentRowDto,
  ConsolidatedOverviewPayloadDto,
  ConsolidatedServiceRowDto,
} from '@/modules/equipment/server/consolidated-overview-types';
import { ConsolidatedEquipmentTable } from './ConsolidatedEquipmentTable';
import { ConsolidatedKpiSummary } from './ConsolidatedKpiSummary';
import { ConsolidatedServicesTable } from './ConsolidatedServicesTable';

type Props = {
  readonly payload: ConsolidatedOverviewPayloadDto | null;
  readonly onOpenDemand: () => void;
  readonly onOpenDispatch: () => void;
  readonly onOpenStock: () => void;
};

function matchesQuery(code: string, name: string, query: string): boolean {
  if (!query) return true;
  return code.toLowerCase().includes(query) || name.toLowerCase().includes(query);
}

function hasEquipmentMovement(row: ConsolidatedEquipmentRowDto): boolean {
  return (
    row.currentStockQuantity > 0 ||
    row.demandQuantity > 0 ||
    row.incomingQuantity > 0 ||
    row.draftPoQuantity > 0 ||
    row.managerForecastQuantity > 0
  );
}

function hasServiceMovement(row: ConsolidatedServiceRowDto): boolean {
  return row.totalCount > 0;
}

export function ConsolidatedOverviewTab({ payload, onOpenDemand, onOpenDispatch, onOpenStock }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZeroed, setHideZeroed] = useState(false);

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const visibleEquipments = useMemo(() => {
    const base = payload?.equipments ?? [];
    return base.filter((row) => {
      if (hideZeroed && !hasEquipmentMovement(row)) return false;
      return matchesQuery(row.productCode, row.productName, normalizedQuery);
    });
  }, [payload?.equipments, hideZeroed, normalizedQuery]);

  const visibleServices = useMemo(() => {
    const base = payload?.services ?? [];
    return base.filter((row) => {
      if (hideZeroed && !hasServiceMovement(row)) return false;
      return matchesQuery(row.productCode, row.productName, normalizedQuery);
    });
  }, [payload?.services, hideZeroed, normalizedQuery]);

  const unassignedShortages = (payload?.equipments ?? []).filter(
    (row) => row.shortageQuantity > 0 && !row.supplierId,
  );

  if (!payload) return null;

  return (
    <div className="flex flex-col gap-4">
      <ConsolidatedKpiSummary totals={payload.totals} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3">
        <input
          type="search"
          aria-label="Buscar equipamento ou serviço por código ou nome"
          placeholder="Buscar por código ou nome..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="w-full max-w-sm rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]"
        />
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--color-text-secondary)]">
          <input
            type="checkbox"
            checked={hideZeroed}
            onChange={(event) => setHideZeroed(event.target.checked)}
            className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]"
          />
          <span>Ocultar zerados</span>
        </label>
      </div>

      {unassignedShortages.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-surface)] px-4 py-2.5 text-xs text-[var(--status-warning-text)]"
        >
          <strong>Atenção:</strong> {unassignedShortages.length} equipamento(s) em falta sem fornecedor vigente vinculado.
        </div>
      )}

      <ConsolidatedEquipmentTable
        rows={visibleEquipments}
        onOpenDemand={onOpenDemand}
        onOpenDispatch={onOpenDispatch}
        onOpenStock={onOpenStock}
      />

      <ConsolidatedServicesTable rows={visibleServices} />
    </div>
  );
}

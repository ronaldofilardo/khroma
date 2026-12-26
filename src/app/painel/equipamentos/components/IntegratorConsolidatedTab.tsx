'use client';

import { useMemo, useState } from 'react';
import type {
  IntegratorConsolidatedEquipmentRowDto,
  IntegratorConsolidatedPayloadDto,
} from '@/modules/equipment/server/partner-consolidated-types';
import { ConsolidatedKpiStrip, type ConsolidatedKpiCard } from '@/app/painel/distribuicao/consolidated-components/ConsolidatedKpiStrip';
import { ConsolidatedServicesTable } from '@/app/painel/distribuicao/consolidated-components/ConsolidatedServicesTable';
import { IntegratorConsolidatedEquipmentTable } from './IntegratorConsolidatedEquipmentTable';

type Props = {
  readonly payload: IntegratorConsolidatedPayloadDto;
  readonly isRefreshing: boolean;
  readonly onRefresh: () => void;
  readonly onOpenStock: () => void;
};

function matchesQuery(code: string, name: string, query: string): boolean {
  if (!query) return true;
  return code.toLowerCase().includes(query) || name.toLowerCase().includes(query);
}

function hasEquipmentMovement(row: IntegratorConsolidatedEquipmentRowDto): boolean {
  return row.onHandQuantity > 0 || row.inTransitQuantity > 0 || row.requestedQuantity > 0 || row.installedQuantity > 0;
}

export function IntegratorConsolidatedTab({ payload, isRefreshing, onRefresh, onOpenStock }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZeroed, setHideZeroed] = useState(false);
  const normalizedQuery = searchTerm.trim().toLowerCase();

  const visibleEquipments = useMemo(
    () => payload.equipments.filter((row) => (!hideZeroed || hasEquipmentMovement(row)) && matchesQuery(row.productCode, row.productName, normalizedQuery)),
    [payload.equipments, hideZeroed, normalizedQuery],
  );

  const visibleServices = useMemo(
    () => payload.services.filter((row) => (!hideZeroed || row.totalCount > 0) && matchesQuery(row.productCode, row.productName, normalizedQuery)),
    [payload.services, hideZeroed, normalizedQuery],
  );

  const { totals } = payload;
  const kpiCards: readonly ConsolidatedKpiCard[] = [
    { label: 'Em mãos', value: `${totals.onHandTotal}`, detail: 'Unidades consignadas' },
    { label: 'Em trânsito', value: `${totals.inTransitTotal}`, detail: 'Aguardando conferência' },
    { label: 'Solicitado', value: `${totals.requestedTotal}`, detail: 'Pedidos em aberto' },
    { label: 'Instalados', value: `${totals.installedTotal}`, detail: 'Em operação nos clientes' },
    { label: 'Serviços ativos', value: `${totals.activeServicesTotal}`, detail: 'Licenças ativas em clientes' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ConsolidatedKpiStrip cards={kpiCards} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3">
        <input
          type="search"
          aria-label="Buscar equipamento ou serviço por código ou nome"
          placeholder="Buscar por código ou nome..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="w-full max-w-sm rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]"
        />
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={hideZeroed}
              onChange={(event) => setHideZeroed(event.target.checked)}
              className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]"
            />
            <span>Ocultar zerados</span>
          </label>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]"
          >
            {isRefreshing ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>
      </div>
      <IntegratorConsolidatedEquipmentTable rows={visibleEquipments} onOpenStock={onOpenStock} />
      <ConsolidatedServicesTable rows={visibleServices} />
    </div>
  );
}

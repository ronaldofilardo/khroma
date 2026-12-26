'use client';

import { useMemo, useState } from 'react';
import type {
  DistributorConsolidatedEquipmentRowDto,
  DistributorConsolidatedPayloadDto,
} from '@/modules/equipment/server/partner-consolidated-types';
import { ConsolidatedKpiStrip, type ConsolidatedKpiCard } from '../consolidated-components/ConsolidatedKpiStrip';
import { ConsolidatedServicesTable } from '../consolidated-components/ConsolidatedServicesTable';
import { DistributorConsolidatedEquipmentTable } from './DistributorConsolidatedEquipmentTable';

type Props = {
  readonly payload: DistributorConsolidatedPayloadDto | null;
  readonly onOpenSent: () => void;
  readonly onOpenReceived: () => void;
  readonly onOpenStock: () => void;
};

function matchesQuery(code: string, name: string, query: string): boolean {
  if (!query) return true;
  return code.toLowerCase().includes(query) || name.toLowerCase().includes(query);
}

function hasEquipmentMovement(row: DistributorConsolidatedEquipmentRowDto): boolean {
  return (
    row.currentStockQuantity > 0 ||
    row.inTransitQuantity > 0 ||
    row.integratorDemandQuantity > 0 ||
    row.requestedToSuporteQuantity > 0
  );
}

export function DistributorConsolidatedTab({ payload, onOpenSent, onOpenReceived, onOpenStock }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZeroed, setHideZeroed] = useState(false);
  const normalizedQuery = searchTerm.trim().toLowerCase();

  const visibleEquipments = useMemo(
    () => (payload?.equipments ?? []).filter((row) => (!hideZeroed || hasEquipmentMovement(row)) && matchesQuery(row.productCode, row.productName, normalizedQuery)),
    [payload?.equipments, hideZeroed, normalizedQuery],
  );

  const visibleServices = useMemo(
    () => (payload?.services ?? []).filter((row) => (!hideZeroed || row.totalCount > 0) && matchesQuery(row.productCode, row.productName, normalizedQuery)),
    [payload?.services, hideZeroed, normalizedQuery],
  );

  if (!payload) return null;

  const { totals } = payload;
  const kpiCards: readonly ConsolidatedKpiCard[] = [
    { label: 'Estoque disponível', value: `${totals.currentStockTotal}`, detail: 'Unidades no armazém local' },
    { label: 'Em trânsito para mim', value: `${totals.inTransitTotal}`, detail: 'Aguardando conferência' },
    { label: 'Demanda integradores', value: `${totals.integratorDemandTotal}`, detail: 'Pedidos pendentes recebidos' },
    {
      label: 'Solicitado ao Suporte',
      value: `${totals.requestedToSuporteTotal}`,
      detail: totals.shortageTotal > 0 ? `${totals.shortageTotal} ainda em falta` : 'Demanda coberta',
      highlightDanger: totals.shortageTotal > 0,
    },
    { label: 'Serviços ativos', value: `${totals.activeServicesTotal}`, detail: 'Licenças ativas na carteira' },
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
      <DistributorConsolidatedEquipmentTable rows={visibleEquipments} onOpenSent={onOpenSent} onOpenReceived={onOpenReceived} onOpenStock={onOpenStock} />
      <ConsolidatedServicesTable rows={visibleServices} />
    </div>
  );
}

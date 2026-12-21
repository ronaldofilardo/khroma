'use client';

import 'leaflet/dist/leaflet.css';
import './simulator-map.css';
import dynamic from 'next/dynamic';
import { useSimulatorMap } from '../hooks/useSimulatorMap';
import { SimulatorMapFilters } from './SimulatorMapFilters';
import { SimulatorMapPinDrawer } from './SimulatorMapPinDrawer';

const DynamicMapCanvas = dynamic(
  () => import('./SimulatorMapCanvas').then((mod) => mod.SimulatorMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs text-[var(--color-text-secondary)]">
        Carregando mapa...
      </div>
    ),
  },
);

type Props = {
  readonly onSimulateSerial: (serialNumber: string) => void;
};

export function SimulatorMapTab({ onSimulateSerial }: Props) {
  const {
    query, searchDraft, setSearchDraft, asyncState, isLoading,
    hasActiveFilters, selectedPin, setSelectedPinKey, updateQuery, clearFilters, refreshNow,
  } = useSimulatorMap();

  const payload = asyncState.payload;

  return (
    <div className="flex flex-col gap-4">
      <SimulatorMapFilters
        query={query}
        searchDraft={searchDraft}
        distributors={payload?.distributors ?? []}
        integrators={payload?.integrators ?? []}
        isLoading={isLoading}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearchDraft}
        onUpdateQuery={updateQuery}
        onClearFilters={clearFilters}
        onRefresh={refreshNow}
      />

      {asyncState.status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--status-danger-surface)] px-4 py-3 text-xs text-[var(--status-danger-text)]">
          <span>{asyncState.message}</span>
          <button type="button" onClick={refreshNow} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 font-semibold text-[var(--color-text-primary)]">
            Tentar novamente
          </button>
        </div>
      )}

      {payload && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-2 text-xs text-[var(--color-text-secondary)]">
          <span><strong className="text-[var(--color-text-primary)]">{payload.plottedCount}</strong> plotado(s) em <strong className="text-[var(--color-text-primary)]">{payload.pins.length}</strong> local(is)</span>
          <span><strong className="text-[var(--color-text-primary)]">{payload.unplottedCount}</strong> sem localização</span>
          {payload.pendingGeocodeCount > 0 && (
            <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]">
              {payload.pendingGeocodeCount} CEP(s) pendentes — clique em Atualizar para continuar
            </span>
          )}
          {payload.truncated && (
            <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]">
              Exibição limitada aos primeiros 5.000 equipamentos. Aplique filtros.
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <DynamicMapCanvas pins={payload?.pins ?? []} onSelectPin={setSelectedPinKey} />
        <SimulatorMapPinDrawer pin={selectedPin} onClose={() => setSelectedPinKey(null)} onSimulateSerial={onSimulateSerial} />
      </div>
    </div>
  );
}

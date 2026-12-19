'use client';

import { useSimulatorEquipments } from '../hooks/useSimulatorEquipments';
import { SimulatorEquipmentsFilters } from './SimulatorEquipmentsFilters';
import { SimulatorEquipmentsTable } from './SimulatorEquipmentsTable';

type Props = {
  readonly onSimulateSerial: (serialNumber: string) => void;
};

export function SimulatorEquipmentsTab({ onSimulateSerial }: Props) {
  const {
    query,
    searchDraft,
    setSearchDraft,
    asyncState,
    isLoading,
    hasActiveFilters,
    updateQuery,
    clearFilters,
    refreshNow,
  } = useSimulatorEquipments();

  const pageData = asyncState.pageData;

  return (
    <div className="flex flex-col gap-4">
      <SimulatorEquipmentsFilters
        query={query}
        searchDraft={searchDraft}
        isLoading={isLoading}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearchDraft}
        onUpdateQuery={updateQuery}
        onClearFilters={clearFilters}
        onRefresh={refreshNow}
      />

      {asyncState.status === 'error' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--status-danger-surface)] px-4 py-3 text-xs text-[var(--status-danger-text)]"
        >
          <span>{asyncState.message}</span>
          <button
            type="button"
            onClick={refreshNow}
            className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 font-semibold text-[var(--color-text-primary)]"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!pageData && asyncState.status === 'loading' && (
        <div
          aria-busy="true"
          className="flex h-[280px] flex-col gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4"
        >
          <div className="h-8 w-full rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-10 w-full rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-10 w-full rounded bg-[var(--color-surface-subtle)]" />
          <div className="h-10 w-full rounded bg-[var(--color-surface-subtle)]" />
        </div>
      )}

      {pageData && pageData.rows.length === 0 && (
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-8 text-center text-xs text-[var(--color-text-secondary)]">
          Nenhum equipamento encontrado para os filtros selecionados.
        </div>
      )}

      {pageData && pageData.rows.length > 0 && (
        <SimulatorEquipmentsTable
          pageData={pageData}
          isLoading={isLoading}
          onPageChange={(page) => updateQuery({ page })}
          onSimulateSerial={onSimulateSerial}
        />
      )}
    </div>
  );
}

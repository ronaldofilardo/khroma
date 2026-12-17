'use client';

import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';
import type { StockTrackingQueryInput } from '@/modules/equipment/stock-tracking-schemas';
import { StockFilterSelect } from './StockFilterSelect';

export type StockFilterOption = { readonly id: string; readonly name: string; readonly code?: string };

type Props = {
  readonly scope: StockTrackingScope;
  readonly query: StockTrackingQueryInput;
  readonly distributors: readonly StockFilterOption[];
  readonly integrators: readonly StockFilterOption[];
  readonly batchCodes: readonly string[];
  readonly onUpdateQuery: (patch: Partial<StockTrackingQueryInput>) => void;
};

const optVal = (val: string): string | undefined => (val || undefined);

export function StockScopeExtraFilters({
  scope, query, distributors, integrators, batchCodes, onUpdateQuery,
}: Props) {
  if (scope === 'DISTRIBUTOR' && integrators.length > 0) {
    return (
      <StockFilterSelect
        label="Filtrar por integrador" value={query.integratorId ?? ''} placeholder="Todos os integradores"
        options={integrators.map((org) => ({ value: org.id, label: org.name }))}
        onChange={(val) => onUpdateQuery({ integratorId: optVal(val) })}
      />
    );
  }
  if (scope !== 'GLOBAL') return null;

  return (
    <>
      {distributors.length > 0 && (
        <StockFilterSelect
          label="Filtrar por distribuidor" value={query.distributorId ?? ''} placeholder="Todos os gestores"
          options={distributors.map((dist) => ({ value: dist.id, label: dist.name }))}
          onChange={(val) => onUpdateQuery({ distributorId: optVal(val) })}
        />
      )}
      {batchCodes.length > 0 && (
        <StockFilterSelect
          label="Filtrar por lote" value={query.batchCode ?? ''} placeholder="Todos os lotes"
          options={batchCodes.map((code) => ({ value: code, label: code }))}
          onChange={(val) => onUpdateQuery({ batchCode: optVal(val) })}
        />
      )}
    </>
  );
}

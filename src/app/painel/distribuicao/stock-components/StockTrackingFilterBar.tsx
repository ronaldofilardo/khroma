'use client';

import type {
  StockComodatoState, StockKitRole, StockLicenseState, StockLifecycleStage,
} from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';
import type { StockTrackingQueryInput } from '@/modules/equipment/stock-tracking-schemas';
import { StockFilterSelect } from './StockFilterSelect';
import { StockScopeExtraFilters, type StockFilterOption } from './StockScopeExtraFilters';
import {
  COMODATO_FILTER_OPTIONS,
  getSearchPlaceholderForScope,
  getStageOptionsForScope,
  KIT_ROLE_FILTER_OPTIONS,
  LICENSE_FILTER_OPTIONS,
} from './stock-tracking-filter-options';

type Props = {
  readonly searchDraft: string;
  readonly onSearchChange: (val: string) => void;
  readonly query: StockTrackingQueryInput;
  readonly scope?: StockTrackingScope;
  readonly products: readonly StockFilterOption[];
  readonly distributors?: readonly StockFilterOption[];
  readonly integrators?: readonly StockFilterOption[];
  readonly batchCodes?: readonly string[];
  readonly hasActiveFilters: boolean;
  readonly onUpdateQuery: (patch: Partial<StockTrackingQueryInput>) => void;
  readonly onClearFilters: () => void;
};

const optVal = <T extends string>(val: string): T | undefined => (val ? (val as T) : undefined);

export function StockTrackingFilterBar({
  searchDraft, onSearchChange, query, scope = 'GLOBAL', products,
  distributors = [], integrators = [], batchCodes = [], hasActiveFilters, onUpdateQuery, onClearFilters,
}: Props) {
  const productOptions = products.map((prod) => ({
    value: prod.id,
    label: prod.code ? `${prod.code} — ${prod.name}` : prod.name,
  }));

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3">
      <input
        id="stock-tracking-search"
        name="stockTrackingSearch"
        type="search"
        value={searchDraft}
        onChange={(ev) => onSearchChange(ev.target.value)}
        placeholder={getSearchPlaceholderForScope(scope)}
        aria-label="Buscar equipamento por número de série, kit, pedido, lote, nota fiscal ou cliente"
        className="min-w-[200px] flex-1 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]"
      />
      <StockFilterSelect label="Filtrar por etapa do ciclo" value={query.stage ?? ''} placeholder="Todas as etapas" options={getStageOptionsForScope(scope)} onChange={(val) => onUpdateQuery({ stage: optVal<StockLifecycleStage>(val) })} />
      <StockFilterSelect label="Filtrar por tipo de kit" value={query.kitRole ?? ''} placeholder="Todos os tipos" options={KIT_ROLE_FILTER_OPTIONS} onChange={(val) => onUpdateQuery({ kitRole: optVal<StockKitRole>(val) })} />
      <StockFilterSelect label="Filtrar por comodato" value={query.comodatoState ?? ''} placeholder="Todos os comodatos" options={COMODATO_FILTER_OPTIONS} onChange={(val) => onUpdateQuery({ comodatoState: optVal<StockComodatoState>(val) })} />
      <StockFilterSelect label="Filtrar por licença" value={query.licenseState ?? ''} placeholder="Todas as licenças" options={LICENSE_FILTER_OPTIONS} onChange={(val) => onUpdateQuery({ licenseState: optVal<StockLicenseState>(val) })} />
      <StockFilterSelect label="Filtrar por produto" value={query.productId ?? ''} placeholder="Todos os produtos" options={productOptions} onChange={(val) => onUpdateQuery({ productId: optVal(val) })} />
      <StockScopeExtraFilters
        scope={scope} query={query} distributors={distributors}
        integrators={integrators} batchCodes={batchCodes} onUpdateQuery={onUpdateQuery}
      />
      {hasActiveFilters && (
        <button type="button" onClick={onClearFilters} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
          Limpar
        </button>
      )}
    </div>
  );
}

'use client';

import { STOCK_LICENSE_LABELS } from '@/modules/equipment/domain/stock-billing-labels';
import { STOCK_KIT_ROLE_LABELS } from '@/modules/equipment/domain/stock-kit-role-rules';
import { STOCK_LIFECYCLE_LABELS } from '@/modules/equipment/domain/stock-lifecycle-labels';
import {
  STOCK_COMODATO_STATES, STOCK_KIT_ROLES, STOCK_LICENSE_STATES, STOCK_LIFECYCLE_STAGES,
  type StockComodatoState, type StockKitRole, type StockLicenseState, type StockLifecycleStage,
} from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';
import type { StockTrackingQueryInput } from '@/modules/equipment/stock-tracking-schemas';
import { StockFilterSelect } from './StockFilterSelect';

type FilterOption = { readonly id: string; readonly name: string; readonly code?: string };

type Props = {
  readonly searchDraft: string;
  readonly onSearchChange: (val: string) => void;
  readonly query: StockTrackingQueryInput;
  readonly scope?: StockTrackingScope;
  readonly products: readonly FilterOption[];
  readonly distributors?: readonly FilterOption[];
  readonly batchCodes?: readonly string[];
  readonly hasActiveFilters: boolean;
  readonly onUpdateQuery: (patch: Partial<StockTrackingQueryInput>) => void;
  readonly onClearFilters: () => void;
};

const COMODATO_OPTIONS = STOCK_COMODATO_STATES.map((st) => ({
  value: st,
  label: { NONE: 'Sem comodato', RESERVED: 'Reservado', ACTIVE: 'Ativo', OVERDUE: 'Atrasado', PAID_OFF: 'Quitado' }[st],
}));
const KIT_ROLE_OPTIONS = STOCK_KIT_ROLES.map((role) => ({ value: role, label: STOCK_KIT_ROLE_LABELS[role].label }));
const LICENSE_OPTIONS = STOCK_LICENSE_STATES.filter((st) => st !== 'NOT_APPLICABLE').map((st) => ({
  value: st, label: STOCK_LICENSE_LABELS[st].label,
}));
const GLOBAL_STAGE_OPTIONS = STOCK_LIFECYCLE_STAGES.map((st) => ({ value: st, label: STOCK_LIFECYCLE_LABELS[st].label }));
const INTEGRATOR_STAGE_OPTIONS = ([
  'IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR', 'ACTIVE_AT_CLIENT',
  'INSTALLED_AWAITING_LICENSE', 'BLOCKED_DELINQUENCY', 'DEACTIVATED', 'RMA', 'WRITTEN_OFF',
] as const).map((st) => ({ value: st, label: STOCK_LIFECYCLE_LABELS[st].label }));

const optVal = <T extends string>(val: string): T | undefined => (val ? (val as T) : undefined);

function GlobalScopeExtraFilters({
  query, distributors, batchCodes, onUpdateQuery,
}: {
  readonly query: StockTrackingQueryInput;
  readonly distributors: readonly FilterOption[];
  readonly batchCodes: readonly string[];
  readonly onUpdateQuery: (patch: Partial<StockTrackingQueryInput>) => void;
}) {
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

export function StockTrackingFilterBar({
  searchDraft, onSearchChange, query, scope = 'GLOBAL', products,
  distributors = [], batchCodes = [], hasActiveFilters, onUpdateQuery, onClearFilters,
}: Props) {
  const isGlobal = scope === 'GLOBAL';
  const stageOptions = isGlobal ? GLOBAL_STAGE_OPTIONS : INTEGRATOR_STAGE_OPTIONS;
  const productOptions = products.map((prod) => ({ value: prod.id, label: prod.code ? `${prod.code} — ${prod.name}` : prod.name }));

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3">
      <input
        type="search"
        value={searchDraft}
        onChange={(ev) => onSearchChange(ev.target.value)}
        placeholder={isGlobal ? 'Buscar por S/N, kit, pedido, lote, NF, fornecedor ou cliente...' : 'Buscar por S/N, S/N do kit, pedido, lote, NF ou cliente...'}
        aria-label="Buscar equipamento por número de série, kit, pedido, lote, nota fiscal ou cliente"
        className="min-w-[240px] flex-1 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]"
      />
      <StockFilterSelect label="Filtrar por etapa do ciclo" value={query.stage ?? ''} placeholder="Todas as etapas" options={stageOptions} onChange={(val) => onUpdateQuery({ stage: optVal<StockLifecycleStage>(val) })} />
      <StockFilterSelect label="Filtrar por tipo de kit" value={query.kitRole ?? ''} placeholder="Todos os tipos" options={KIT_ROLE_OPTIONS} onChange={(val) => onUpdateQuery({ kitRole: optVal<StockKitRole>(val) })} />
      <StockFilterSelect label="Filtrar por comodato" value={query.comodatoState ?? ''} placeholder="Todos os comodatos" options={COMODATO_OPTIONS} onChange={(val) => onUpdateQuery({ comodatoState: optVal<StockComodatoState>(val) })} />
      <StockFilterSelect label="Filtrar por licença" value={query.licenseState ?? ''} placeholder="Todas as licenças" options={LICENSE_OPTIONS} onChange={(val) => onUpdateQuery({ licenseState: optVal<StockLicenseState>(val) })} />
      <StockFilterSelect label="Filtrar por produto" value={query.productId ?? ''} placeholder="Todos os produtos" options={productOptions} onChange={(val) => onUpdateQuery({ productId: optVal(val) })} />
      {isGlobal && <GlobalScopeExtraFilters query={query} distributors={distributors} batchCodes={batchCodes} onUpdateQuery={onUpdateQuery} />}
      {hasActiveFilters && (
        <button type="button" onClick={onClearFilters} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
          Limpar
        </button>
      )}
    </div>
  );
}

'use client';

import { Button } from '@/design-system/primitives/button';

type Props = {
  readonly scope: string;
  readonly integrators: readonly { readonly id: string; readonly name: string }[];
  readonly currentPeriod?: string;
  readonly currentStatus?: string;
  readonly currentIntegratorId?: string;
  readonly currentConsumerQuery?: string;
};

export function FaturamentoFilterBar({
  scope,
  integrators,
  currentPeriod,
  currentStatus,
  currentIntegratorId,
  currentConsumerQuery,
}: Props) {
  return (
    <form
      method="GET"
      action="/painel/faturamento"
      className="flex flex-wrap items-end gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 text-xs"
    >
      <div>
        <label htmlFor="filter-period" className="block font-medium text-[var(--text-secondary)]">
          Período (AAAA-MM)
        </label>
        <input
          id="filter-period"
          name="period"
          type="text"
          placeholder="Ex.: 2026-11"
          defaultValue={currentPeriod ?? ''}
          className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="filter-status" className="block font-medium text-[var(--text-secondary)]">
          Status da Cobrança
        </label>
        <select
          id="filter-status"
          name="status"
          defaultValue={currentStatus ?? ''}
          className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
        >
          <option value="">Todos os status</option>
          <option value="EMITIDA">EMITIDA</option>
          <option value="PAGA">PAGA</option>
          <option value="VENCIDA">VENCIDA</option>
        </select>
      </div>

      {(scope === 'SUPORTE' || scope === 'GESTOR') && integrators.length > 0 && (
        <div>
          <label htmlFor="filter-integrator" className="block font-medium text-[var(--text-secondary)]">
            Integrador
          </label>
          <select
            id="filter-integrator"
            name="integratorId"
            defaultValue={currentIntegratorId ?? ''}
            className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
          >
            <option value="">Todos os integradores</option>
            {integrators.map((integrator) => (
              <option key={integrator.id} value={integrator.id}>
                {integrator.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="filter-consumer" className="block font-medium text-[var(--text-secondary)]">
          Buscar Consumidor
        </label>
        <input
          id="filter-consumer"
          name="consumerQuery"
          type="text"
          placeholder="Nome do cliente..."
          defaultValue={currentConsumerQuery ?? ''}
          className="mt-1 h-8 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 text-xs text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 pt-4">
        <Button type="submit" variant="solid">
          Filtrar
        </Button>
        <a
          href="/painel/faturamento"
          className="text-xs text-[var(--text-muted)] underline hover:text-[var(--text-secondary)]"
        >
          Limpar
        </a>
      </div>
    </form>
  );
}

'use client';

import type { DispatchRecipientFilter, DispatchShipmentStatus } from '@/modules/equipment/domain/suporte-dispatch-status-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';

export function SuporteDispatchFilterBar({
  searchQuery,
  onSearchChange,
  shipmentStatus,
  onStatusChange,
  recipientType,
  onRecipientChange,
  periodDays,
  onPeriodChange,
  onClear,
  hasFilters,
}: {
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly shipmentStatus: 'ALL' | DispatchShipmentStatus;
  readonly onStatusChange: (status: 'ALL' | DispatchShipmentStatus) => void;
  readonly recipientType: DispatchRecipientFilter;
  readonly onRecipientChange: (recipient: DispatchRecipientFilter) => void;
  readonly periodDays: number;
  readonly onPeriodChange: (days: number) => void;
  readonly onClear: () => void;
  readonly hasFilters: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <TableSearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Buscar pedido, NF de remessa, S/N ou parceiro..."
        label="Buscar solicitações de remessa por código, NF ou S/N"
      />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select aria-label="Filtrar por status de expedição" value={shipmentStatus} onChange={(event) => onStatusChange(event.target.value as 'ALL' | DispatchShipmentStatus)} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="ALL">Todos os status</option>
          <option value="PENDENTE">Pendentes</option>
          <option value="EM_TRANSITO">Em trânsito</option>
          <option value="ENTREGUE">Entregues</option>
          <option value="RECUSADO">Recusados</option>
          <option value="CANCELADO">Cancelados</option>
        </select>
        <select aria-label="Filtrar por destinatário" value={recipientType} onChange={(event) => onRecipientChange(event.target.value as DispatchRecipientFilter)} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value="ALL">Todos os destinos</option>
          <option value="DISTRIBUTOR">Gestor Distribuidor</option>
          <option value="INTEGRATOR">Integrador Direto</option>
        </select>
        <select aria-label="Filtrar por período" value={periodDays} onChange={(event) => onPeriodChange(Number(event.target.value))} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-[var(--color-text-primary)]">
          <option value={0}>Todo o período</option>
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={90}>Últimos 90 dias</option>
        </select>
        {hasFilters && (
          <button type="button" onClick={onClear} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
            Limpar
          </button>
        )}
      </div>
    </div>
  );
}

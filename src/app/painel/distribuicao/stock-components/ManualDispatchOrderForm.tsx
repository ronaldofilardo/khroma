'use client';

import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { StockInventoryItemDto } from '../stock-types';
import { ManualDispatchSerialList } from './ManualDispatchSerialList';

export function ManualDispatchOrderForm({
  order,
  remaining,
  matchingUnits,
  selectedSerials,
  isPending,
  formAction,
  onToggleSerial,
}: {
  readonly order: EquipmentRequestDto;
  readonly remaining: number;
  readonly matchingUnits: readonly StockInventoryItemDto[];
  readonly selectedSerials: readonly string[];
  readonly isPending: boolean;
  readonly formAction: (payload: FormData) => void;
  readonly onToggleSerial: (serial: string) => void;
}) {
  if (order.isKit) {
    return (
      <div className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)]">
        O pedido <strong>{order.requestCode}</strong> é um <strong>Kit</strong> (exige vinculação de câmeras). Atenda este pedido pela Aba 4 (Solicitações de Remessa).
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="requestId" value={order.id} />
      <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs">
          <span className="font-bold text-[var(--color-text-primary)]">{order.requesterOrg?.name ?? 'Parceiro'}</span>
          <span className="ml-2 rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
            {order.requesterOrg?.isDistributor ? 'Gestor' : 'Integrador Direto'}
          </span>
          <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">{order.product.code} — Saldo: {remaining} un</p>
        </div>
        <TransportInvoiceField id="lookupTransportInvoice" />
        <button
          type="submit"
          disabled={isPending || selectedSerials.length === 0 || remaining === 0}
          className="w-full rounded bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
        >
          {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length}/${remaining} un do Pedido`}
        </button>
      </div>
      <ManualDispatchSerialList
        units={matchingUnits}
        selectedSerials={selectedSerials}
        maxSelectable={remaining}
        onToggleSerial={onToggleSerial}
        emptyMessage={`Sem unidades em EM_ESTOQUE para ${order.product.name}.`}
      />
    </form>
  );
}

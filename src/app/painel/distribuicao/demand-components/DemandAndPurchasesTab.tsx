'use client';

import { useState } from 'react';
import type { DemandConsolidatedRowDto } from '@/modules/equipment/server/demand-consolidation-types';
import { DemandProductRow } from './DemandProductRow';
import { PrebuildPurchaseOrderModal } from './PrebuildPurchaseOrderModal';
import { PurchaseOrderListCard } from './PurchaseOrderListCard';

type Props = {
  readonly payload: {
    readonly rows: readonly DemandConsolidatedRowDto[];
    readonly purchaseOrders: readonly import('@/modules/equipment/server/demand-consolidation-types').PurchaseOrderDto[];
  } | null;
  readonly onReload: () => void;
};

function hasAnyMovement(row: DemandConsolidatedRowDto): boolean {
  return (
    row.demandQuantity > 0 ||
    row.reservedQuantity > 0 ||
    row.availableQuantity > 0 ||
    row.incomingQuantity > 0 ||
    row.managerForecastQuantity > 0
  );
}

export function DemandAndPurchasesTab({ payload, onReload }: Props) {
  const [prebuildOpen, setPrebuildOpen] = useState(false);
  const [hideEmpty, setHideEmpty] = useState(true);
  const rows = payload?.rows ?? [];
  const orders = payload?.purchaseOrders ?? [];
  const visibleRows = hideEmpty ? rows.filter(hasAnyMovement) : rows;
  const hiddenCount = rows.length - visibleRows.length;
  const unassignedShortages = rows.filter((row) => row.shortageQuantity > 0 && !row.supplierId);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
        <div>
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">Demanda Consolidada &amp; Compras</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Aglutina pedidos no Suporte Central, descontando unidades reservadas, livres e a caminho.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
            <input type="checkbox" checked={hideEmpty} onChange={(ev) => setHideEmpty(ev.target.checked)} className="rounded" />
            <span>Ocultar zerados{hiddenCount > 0 ? ` (${hiddenCount})` : ''}</span>
          </label>
          <button
            type="button"
            onClick={() => setPrebuildOpen(true)}
            className="rounded bg-[var(--accent-brand)] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            Pré-montar pedido
          </button>
        </div>
      </div>

      {unassignedShortages.length > 0 && (
        <div role="alert" className="rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-surface)] p-3 text-xs text-[var(--status-warning-text)]">
          <strong>Atenção:</strong> {unassignedShortages.length} produto(s) em falta estão sem fornecedor vigente vinculado.
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <table className="w-full min-w-[700px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
              <th className="px-3 py-2.5 text-left">Produto</th>
              <th className="px-3 py-2.5 text-right">Demanda</th>
              <th className="px-3 py-2.5 text-right">Reservado</th>
              <th className="px-3 py-2.5 text-right">Disponível (livre)</th>
              <th className="px-3 py-2.5 text-right">A caminho</th>
              <th className="px-3 py-2.5 text-right">Falta</th>
              <th className="px-3 py-2.5 text-right">Previsão (Gestores)</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => <DemandProductRow key={row.productId} row={row} />)}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-xs text-[var(--color-text-muted)]">
                  Nenhum produto com movimentação ou demanda pendente.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PurchaseOrderListCard orders={orders} onChanged={onReload} />
      {prebuildOpen && (
        <PrebuildPurchaseOrderModal rows={rows} onClose={() => setPrebuildOpen(false)} onCreated={() => { setPrebuildOpen(false); onReload(); }} />
      )}
    </div>
  );
}

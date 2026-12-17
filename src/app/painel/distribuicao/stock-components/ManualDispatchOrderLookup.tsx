'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { StockInventoryItemDto } from '../stock-types';
import { ManualDispatchOrderForm } from './ManualDispatchOrderForm';

export function ManualDispatchOrderLookup({
  requests,
  centralUnits,
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly centralUnits: readonly StockInventoryItemDto[];
}) {
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);

  const pendingOrders = useMemo(
    () => requests.filter((req) => req.status === 'PENDENTE' && matchesEquipmentRequestSearch(req, searchText)),
    [requests, searchText],
  );
  const selectedOrder = pendingOrders.find((req) => req.id === selectedId) ?? pendingOrders[0] ?? null;
  const remaining = selectedOrder ? Math.max(0, selectedOrder.quantity - (selectedOrder._count?.fulfillments ?? 0)) : 0;
  const matchingUnits = useMemo(
    () => (selectedOrder ? centralUnits.filter((unit) => unit.product.id === selectedOrder.product.id) : []),
    [centralUnits, selectedOrder],
  );

  useEffect(() => {
    if (state.ok) setSelectedSerials([]);
  }, [state]);

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(serial) ? prev.filter((entry) => entry !== serial) : prev.length >= remaining ? prev : [...prev, serial],
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {state.message && (
        <div className={`rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="orderLookupSearch" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
            Buscar Nº do Pedido (Gestor ou Integrador):
          </label>
          <input
            id="orderLookupSearch"
            type="search"
            value={searchText}
            onChange={(event) => { setSearchText(event.target.value); setSelectedSerials([]); }}
            placeholder="Ex: REQ-2026-001, parceiro ou produto..."
            className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="orderLookupSelect" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
            Pedido Pendente no Suporte Central ({pendingOrders.length}):
          </label>
          <select
            id="orderLookupSelect"
            value={selectedOrder?.id ?? ''}
            onChange={(event) => { setSelectedId(event.target.value); setSelectedSerials([]); }}
            className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
          >
            {pendingOrders.length === 0 && <option value="">Nenhum pedido pendente encontrado</option>}
            {pendingOrders.map((req) => (
              <option key={req.id} value={req.id}>
                {req.requestCode} — {req.requesterOrg?.name ?? 'Parceiro'} ({req.isKit ? 'KIT' : `${req.product.code}, ${req.quantity} un`})
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedOrder && (
        <ManualDispatchOrderForm
          order={selectedOrder}
          remaining={remaining}
          matchingUnits={matchingUnits}
          selectedSerials={selectedSerials}
          isPending={isPending}
          formAction={formAction}
          onToggleSerial={toggleSerial}
        />
      )}
    </div>
  );
}

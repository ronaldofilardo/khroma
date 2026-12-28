'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchCentralToDistributorAction } from '@/modules/equipment/server/stock-actions';
import type { EnrichedDistributorOption } from '@/modules/equipment/domain/distributor-option-summary';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import { initialStockActionState, type StockInventoryItemDto } from '../stock-types';
import { ManualDispatchSerialList } from './ManualDispatchSerialList';
import { Label } from '@/design-system/typography/label';

export function ManualDistributorDirectForm({
  centralUnits,
  distributorOptions,
}: {
  readonly centralUnits: readonly StockInventoryItemDto[];
  readonly distributorOptions: readonly EnrichedDistributorOption[];
}) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(dispatchCentralToDistributorAction, initialStockActionState);

  useEffect(() => {
    if (state.ok) setSelectedSerials([]);
  }, [state]);

  const toggleSerial = (targetSerial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(targetSerial) ? prev.filter((entry) => entry !== targetSerial) : [...prev, targetSerial],
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {state.message && (
        <div className={`rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <Label htmlFor="distributorOrgId" size="xs" weight="semibold" className="mb-1">
              Destinatário (Gestor Distribuidor Regional):
            </Label>
            <select
              id="distributorOrgId"
              name="distributorOrgId"
              required
              className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
            >
              <option value="">Selecione o distribuidor autorizado...</option>
              {distributorOptions.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {dist.name} — {dist.pendingOrdersCount} ped. pend. ({dist.pendingUnitsCount} un) · {dist.heldStockCount} em posse
                </option>
              ))}
            </select>
          </div>
          <TransportInvoiceField id="manualTransportInvoice" />
          <button
            type="submit"
            disabled={isPending || selectedSerials.length === 0}
            className="w-full rounded bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length} Equipamento(s) p/ Distribuidor`}
          </button>
        </div>
        <ManualDispatchSerialList units={centralUnits} selectedSerials={selectedSerials} onToggleSerial={toggleSerial} />
      </form>
    </div>
  );
}

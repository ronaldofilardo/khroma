'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchCentralToDistributorAction } from '@/modules/equipment/server/stock-actions';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import { initialStockActionState, type OptionDto, type StockInventoryItemDto } from '../types';

export function ManualDistributorDispatchForm({
  inventory,
  distributors,
}: {
  readonly inventory: readonly StockInventoryItemDto[];
  readonly distributors: readonly OptionDto[];
}) {
  const centralUnits = inventory.filter((record) => record.status === 'EM_ESTOQUE' && !record.parentInventoryId);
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
    <details className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
      <summary className="cursor-pointer text-xs font-bold text-[var(--color-text-primary)] select-none">
        Despacho avulso sem pedido (opcional) — {centralUnits.length} unidade(s) em estoque central
      </summary>

      <div className="mt-4">
        {state.message && (
          <div className={`mb-3 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        {centralUnits.length === 0 ? (
          <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-4 text-center text-xs text-[var(--color-text-muted)]">
            Nenhum equipamento disponível no estoque central da Khroma para remessa avulsa.
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label htmlFor="distributorOrgId" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
                  Destinatário (Gestor Distribuidor Regional):
                </label>
                <select
                  id="distributorOrgId"
                  name="distributorOrgId"
                  required
                  className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
                >
                  <option value="">Selecione o distribuidor autorizado...</option>
                  {distributors.map((distributor) => (
                    <option key={distributor.id} value={distributor.id}>{distributor.name}</option>
                  ))}
                </select>
              </div>
              <TransportInvoiceField id="manualTransportInvoice" />
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isPending || selectedSerials.length === 0}
                  className="w-full rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length} Equipamento(s) p/ Distribuidor`}
                </button>
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2 bg-[var(--color-surface)]">
              {centralUnits.map((record) => (
                <label key={record.id} className="flex items-center gap-3 py-2 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={selectedSerials.includes(record.serialNumber)}
                    onChange={() => toggleSerial(record.serialNumber)}
                    className="rounded text-blue-600"
                  />
                  <span className="font-mono font-bold text-[var(--color-text-primary)]">{record.serialNumber}</span>
                  <span className="text-[var(--color-text-secondary)]">
                    — {record.product.name} (Lote: {record.batch?.code ?? 'Sem lote'}
                    {record.batch?.supplierInvoiceNumber ? ` · NF ${record.batch.supplierInvoiceNumber}` : ''})
                  </span>
                </label>
              ))}
            </div>
          </form>
        )}
      </div>
    </details>
  );
}

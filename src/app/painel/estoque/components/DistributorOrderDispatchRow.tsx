'use client';

import { useActionState, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { PendingDistributorOrder } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../types';

export function DistributorOrderDispatchRow({
  order,
}: {
  readonly order: PendingDistributorOrder<EquipmentRequestDto, StockInventoryItemDto>;
}) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>(order.suggestedSerials);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) => {
      if (prev.includes(serial)) return prev.filter((entry) => entry !== serial);
      return prev.length >= order.remaining ? prev : [...prev, serial];
    });
  };

  const { request, remaining, availableStock } = order;

  return (
    <form action={formAction} className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 flex flex-col gap-3">
      <input type="hidden" name="requestId" value={request.id} />
      <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[var(--color-text-primary)]">
            {request.product.code} — {request.product.name}
          </p>
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Solicitado em {new Date(request.createdAt).toLocaleDateString('pt-BR')}
            {request.notes ? ` · ${request.notes}` : ''}
          </p>
        </div>
        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
          Saldo pendente: {remaining} un
        </span>
      </div>

      {state.message && (
        <div className={`rounded p-2.5 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {availableStock.length === 0 ? (
        <div className="rounded border border-amber-300/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          Sem unidades em EM_ESTOQUE no estoque central para {request.product.name}.
        </div>
      ) : (
        <>
          <div className="max-h-40 overflow-y-auto divide-y divide-[var(--color-border-subtle)] rounded border border-[var(--color-border-subtle)] px-2">
            {availableStock.map((stockUnit) => {
              const checked = selectedSerials.includes(stockUnit.serialNumber);
              const limitReached = !checked && selectedSerials.length >= remaining;
              return (
                <label key={stockUnit.id} className="flex items-center justify-between gap-3 py-1.5 px-1 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={limitReached || isPending}
                      onChange={() => toggleSerial(stockUnit.serialNumber)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-mono font-bold text-[var(--color-text-primary)]">{stockUnit.serialNumber}</span>
                  </span>
                  <span className="text-[11px] text-[var(--color-text-secondary)]">
                    Lote: {stockUnit.batch?.code ?? 'Avulso'}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--color-text-secondary)]">
              {availableStock.length} disponível(is) no estoque central · {selectedSerials.length}/{remaining} selecionado(s)
            </span>
            <button
              type="submit"
              disabled={isPending || selectedSerials.length === 0}
              className="rounded bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Enviando...' : `Confirmar S/N e Enviar (${selectedSerials.length}/${remaining})`}
            </button>
          </div>
        </>
      )}
    </form>
  );
}

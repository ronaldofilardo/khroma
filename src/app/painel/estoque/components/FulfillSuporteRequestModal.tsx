'use client';

import { useActionState, useEffect, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { Modal } from '@/design-system/primitives/modal';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { StockInventoryItemDto } from '../types';

type Props = {
  readonly target: EquipmentRequestDto | null;
  readonly inventory: readonly StockInventoryItemDto[];
  readonly onClose: () => void;
};

export function FulfillSuporteRequestModal({ target, inventory, onClose }: Props) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  if (!target) return null;

  const remaining = Math.max(0, target.quantity - (target._count?.fulfillments ?? 0));
  const matching = inventory.filter((record) => record.status === 'EM_ESTOQUE' && record.product.id === target.product.id);
  const isDistributor = Boolean(target.requesterOrg?.isDistributor);

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) => {
      if (prev.includes(serial)) return prev.filter((entry) => entry !== serial);
      return prev.length >= remaining ? prev : [...prev, serial];
    });
  };

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="Atender Solicitação pelo Estoque Central"
      description="Selecione os números de série em EM_ESTOQUE para despacho imediato."
    >
      <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs flex justify-between items-center gap-2">
        <div>
          <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterOrg?.name ?? 'Solicitante'}</p>
          <p className="text-[var(--color-text-secondary)]">{target.product.code} — {target.product.name}</p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-400">
            {isDistributor ? 'Gestor Distribuidor' : 'Integrador Direto'}
          </span>
          <p className="font-bold text-sm text-[var(--color-text-primary)] mt-1">Saldo: {remaining} un</p>
        </div>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {matching.length === 0 ? (
        <div className="rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          Nenhum equipamento disponível em EM_ESTOQUE para {target.product.name}. Dê entrada em um lote primeiro.
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="requestId" value={target.id} />
          <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
          <div className="max-h-48 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
            {matching.map((stockRecord) => {
              const checked = selectedSerials.includes(stockRecord.serialNumber);
              const disabled = !checked && selectedSerials.length >= remaining;
              return (
                <label key={stockRecord.id} className="flex items-center justify-between gap-3 py-1.5 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
                  <span className="flex items-center gap-2">
                    <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggleSerial(stockRecord.serialNumber)} className="rounded text-blue-600" />
                    <span className="font-mono font-bold text-[var(--color-text-primary)]">{stockRecord.serialNumber}</span>
                  </span>
                  <span className="text-[11px] text-[var(--color-text-secondary)]">Lote: {stockRecord.batch?.code ?? 'Avulso'}</span>
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">Cancelar</button>
            <button type="submit" disabled={isPending || selectedSerials.length === 0} className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length}/${remaining} un`}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

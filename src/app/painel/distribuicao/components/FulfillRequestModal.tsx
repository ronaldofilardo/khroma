'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchToIntegratorAction } from '@/modules/equipment/server/custody-actions';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { FulfillZeroStockAlert } from './FulfillZeroStockAlert';
import { FulfillPartialStockAlert } from './FulfillPartialStockAlert';

type ModalProps = {
  readonly target: EquipmentRequestDto | null;
  readonly availableStock: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onOpenReject?: (req: EquipmentRequestDto) => void;
  readonly onOpenRequestSuporte?: (req: EquipmentRequestDto) => void;
};

function getSubmitLabel(isPending: boolean, selectedCount: number, targetQuantity: number): string {
  if (isPending) return 'Despachando...';
  if (selectedCount > 0 && selectedCount < targetQuantity) {
    return `Despachar ${selectedCount} un (Parcial: restam ${targetQuantity - selectedCount})`;
  }
  return `Despachar ${selectedCount} Totem(s) e Concluir`;
}

export function FulfillRequestModal({
  target,
  availableStock,
  onClose,
  onOpenReject,
  onOpenRequestSuporte,
}: ModalProps) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(dispatchToIntegratorAction, initialCustodyActionState);

  useEffect(() => {
    if (state.ok) {
      onClose();
    }
  }, [state.ok, onClose]);

  if (!target) return null;

  const matching = availableStock.filter(
    (equipment) => equipment.status === 'ESTOQUE_GESTOR' && (equipment.product.id === target.product.id || equipment.product.code === target.product.code),
  );

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(serial) ? prev.filter((entrySerial) => entrySerial !== serial) : [...prev, serial],
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">Atender Pedido de Remessa</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">Despacho físico da Seção 2 diretamente vinculado a esta solicitação.</p>
        </div>

        <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs flex justify-between items-center">
          <div>
            <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterOrg?.name ?? 'Integrador'}</p>
            <p className="text-[var(--color-text-secondary)]">{target.product.code} — {target.product.name}</p>
          </div>
          <span className="font-bold text-sm text-[var(--color-text-primary)]">Pediu: {target.quantity} un</span>
        </div>

        {state.message && (
          <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        {matching.length === 0 ? (
          <FulfillZeroStockAlert
            productName={target.product.name}
            onClose={onClose}
            onOpenReject={onOpenReject ? () => { onClose(); onOpenReject(target); } : undefined}
            onRequestSuporte={onOpenRequestSuporte ? () => { onClose(); onOpenRequestSuporte(target); } : undefined}
          />
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <FulfillPartialStockAlert
              availableCount={matching.length}
              requestedCount={target.quantity}
              onRequestSuporte={onOpenRequestSuporte ? () => { onClose(); onOpenRequestSuporte(target); } : undefined}
            />
            <input type="hidden" name="integratorOrgId" value={target.requesterOrg?.id ?? ''} />
            <input type="hidden" name="requestId" value={target.id} />
            <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
            <div className="max-h-40 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
              {matching.map((equipment) => (
                <label key={equipment.id} className="flex items-center gap-3 py-1.5 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={selectedSerials.includes(equipment.serialNumber)}
                    onChange={() => toggleSerial(equipment.serialNumber)}
                    className="rounded text-blue-600"
                  />
                  <span className="font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
              <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]">Cancelar</button>
              <button type="submit" disabled={isPending || selectedSerials.length === 0} className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                {getSubmitLabel(isPending, selectedSerials.length, target.quantity)}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import { useActionState, useEffect, useState } from 'react';
import { verifyComboAction } from '@/modules/equipment/server/combo-actions';
import { initialComboActionState } from '@/modules/equipment/domain/combo-types';
import type { EquipmentItemDto } from '../types';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly parentEquipment: EquipmentItemDto | null;
};

export function ComboReceiptVerificationModal({ isOpen, onClose, parentEquipment }: ModalProps) {
  const [state, formAction, isPending] = useActionState(verifyComboAction, initialComboActionState);
  const [confirmedSerials, setConfirmedSerials] = useState<readonly string[]>([]);

  const expectedComponents = parentEquipment?.bundleComponents ?? [];

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!isOpen || !parentEquipment) return null;

  const toggleSerial = (serial: string) => {
    setConfirmedSerials((prev) =>
      prev.includes(serial) ? prev.filter((itemSerial) => itemSerial !== serial) : [...prev, serial],
    );
  };

  const allConfirmed = expectedComponents.length > 0 && expectedComponents.every((comp) => confirmedSerials.includes(comp.serialNumber));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl max-h-[90vh] overflow-y-auto flex flex-col gap-4 text-xs">
        <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text-primary)]">🔍 Conferência de Personalização Plug & Play</h2>
            <p className="text-[11px] text-[var(--color-text-secondary)]">Confira fisicamente os seriais das câmeras antes de aceitar a personalização.</p>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">✕</button>
        </div>

        {state.message && (
          <div className={`p-2.5 rounded text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-3.5">
          <input type="hidden" name="parentSerial" value={parentEquipment.serialNumber} />
          <input type="hidden" name="scannedSerialsJson" value={JSON.stringify(confirmedSerials)} />

          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3">
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Equipamento Principal Identificado</span>
            <span className="text-sm font-mono font-bold text-[var(--color-text-primary)]">{parentEquipment.serialNumber}</span>
            <span className="text-xs text-[var(--color-text-secondary)] block">— {parentEquipment.product.name}</span>
            {parentEquipment.currentConsumerAccount && (
              <span className="mt-1 block text-xs font-semibold text-indigo-400">
                👤 Cliente Atendido: {parentEquipment.currentConsumerAccount.name}
              </span>
            )}
          </div>

          <div>
            <span className="font-semibold text-[var(--color-text-primary)] block mb-1">
              Marque as câmeras recebidas ({confirmedSerials.length}/{expectedComponents.length}):
            </span>
            <div className="max-h-40 overflow-y-auto border border-[var(--color-border-subtle)] rounded p-2 flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
              {expectedComponents.map((comp) => {
                const isChecked = confirmedSerials.includes(comp.serialNumber);
                return (
                  <label key={comp.id} className="flex items-center justify-between p-1.5 rounded hover:bg-[var(--color-surface)] cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" checked={isChecked} onChange={() => toggleSerial(comp.serialNumber)} />
                      <span className="font-mono font-bold text-xs">{comp.serialNumber}</span>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${isChecked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-500/20 text-zinc-400'}`}>
                      {isChecked ? '✓ Conferido' : 'Pendente'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">Cancelar</button>
            <button type="submit" disabled={isPending || !allConfirmed} className="px-4 py-1.5 rounded bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {isPending ? 'Verificando e Consignando...' : 'Concluir Conferência & Consignar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

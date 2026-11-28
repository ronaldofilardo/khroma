'use client';

import { useActionState, useEffect, useState } from 'react';
import { assembleComboAction } from '@/modules/equipment/server/combo-actions';
import { initialComboActionState } from '@/modules/equipment/domain/combo-types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
};

export function AssembleComboModal({ isOpen, onClose, readyStock, integrators }: ModalProps) {
  const [state, formAction, isPending] = useActionState(assembleComboAction, initialComboActionState);
  const [selectedParent, setSelectedParent] = useState('');
  const [selectedComponents, setSelectedComponents] = useState<readonly string[]>([]);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!isOpen) return null;

  const toggleComponent = (serial: string) => {
    setSelectedComponents((prev) =>
      prev.includes(serial) ? prev.filter((itemSerial) => itemSerial !== serial) : [...prev, serial],
    );
  };

  const availableComponents = readyStock.filter((eq) => eq.serialNumber !== selectedParent);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl max-h-[90vh] overflow-y-auto flex flex-col gap-4 text-xs">
        <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text-primary)]">📦 Montar & Despachar Combo</h2>
            <p className="text-[11px] text-[var(--color-text-secondary)]">Cruze os seriais do Totem e das Câmeras para envio pronto.</p>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">✕</button>
        </div>

        {state.message && (
          <div className={`p-2.5 rounded text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-3.5">
          <input type="hidden" name="parentSerial" value={selectedParent} />
          <input type="hidden" name="componentSerialsJson" value={JSON.stringify(selectedComponents)} />

          <div>
            <label htmlFor="combo-integrator" className="font-semibold text-[var(--color-text-primary)] block mb-1">
              1. Integrador Destinatário:
            </label>
            <select id="combo-integrator" name="integratorOrgId" required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2">
              <option value="">Selecione o integrador...</option>
              {integrators.map((integ) => (
                <option key={integ.id} value={integ.id}>{integ.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="combo-totem" className="font-semibold text-[var(--color-text-primary)] block mb-1">
              2. Totem Principal:
            </label>
            <select id="combo-totem" value={selectedParent} onChange={(event) => setSelectedParent(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2 font-mono">
              <option value="">Selecione o Totem...</option>
              {readyStock.map((eq) => (
                <option key={eq.id} value={eq.serialNumber}>{eq.serialNumber} — {eq.product.name}</option>
              ))}
            </select>
          </div>

          {selectedParent && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  3. Selecione as Câmeras / Componentes ({selectedComponents.length} selecionados):
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto border border-[var(--color-border-subtle)] rounded p-2 flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
                {availableComponents.map((eq) => {
                  const isChecked = selectedComponents.includes(eq.serialNumber);
                  return (
                    <label key={eq.id} className="flex items-center gap-2 text-[11px] p-1 rounded hover:bg-[var(--color-surface)] cursor-pointer">
                      <input type="checkbox" checked={isChecked} onChange={() => toggleComponent(eq.serialNumber)} />
                      <span className="font-mono font-medium">{eq.serialNumber}</span>
                      <span className="text-[var(--color-text-muted)]">({eq.product.name})</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">Cancelar</button>
            <button type="submit" disabled={isPending || !selectedParent || selectedComponents.length === 0} className="px-4 py-1.5 rounded bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {isPending ? 'Montando e Despachando...' : 'Montar & Despachar Combo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

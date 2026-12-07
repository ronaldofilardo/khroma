'use client';

import { useActionState, useEffect, useState } from 'react';
import { assembleComboAction } from '@/modules/equipment/server/combo-actions';
import { initialComboActionState } from '@/modules/equipment/domain/combo-types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { AssembleComboComponentList } from './AssembleComboComponentList';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly initialIntegratorOrgId?: string;
  readonly initialRequestId?: string;
  readonly initialConsumerAccountId?: string;
  readonly initialConsumerName?: string;
  readonly requiredCamerasCount?: number;
};

export function AssembleComboModal({
  isOpen, onClose, readyStock, integrators,
  initialIntegratorOrgId, initialRequestId, initialConsumerAccountId, initialConsumerName, requiredCamerasCount,
}: ModalProps) {
  const [state, formAction, isPending] = useActionState(assembleComboAction, initialComboActionState);
  const [selectedParent, setSelectedParent] = useState('');
  const [selectedComponents, setSelectedComponents] = useState<readonly string[]>([]);
  const [selectedIntegrator, setSelectedIntegrator] = useState(initialIntegratorOrgId ?? '');

  useEffect(() => { if (initialIntegratorOrgId) setSelectedIntegrator(initialIntegratorOrgId); }, [initialIntegratorOrgId]);
  useEffect(() => { if (state.ok) onClose(); }, [state, onClose]);

  if (!isOpen) return null;

  const toggleComponent = (serial: string) => {
    setSelectedComponents((prev) => prev.includes(serial) ? prev.filter((candidateSerial) => candidateSerial !== serial) : [...prev, serial]);
  };
  const availableComponents = readyStock.filter((equipment) => equipment.serialNumber !== selectedParent && !equipment.parentInventoryId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl max-h-[90vh] overflow-y-auto flex flex-col gap-4 text-xs">
        <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text-primary)]">📦 Montar & Despachar Personalização</h2>
            <p className="text-[11px] text-[var(--color-text-secondary)]">Cruze os seriais do equipamento e das câmeras para envio montado.</p>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">✕</button>
        </div>

        {initialConsumerName && (
          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-indigo-300">
            <span className="font-bold block">🎯 Atendimento ao Cliente:</span>
            <span className="text-sm font-semibold text-white">{initialConsumerName}</span>
            {requiredCamerasCount && <span className="block text-[11px] mt-0.5 text-indigo-400">Demanda solicitada: <strong>{requiredCamerasCount} câmera(s)</strong></span>}
          </div>
        )}

        {state.message && (
          <div className={`p-2.5 rounded text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{state.message}</div>
        )}

        <form action={formAction} className="flex flex-col gap-3.5">
          <input type="hidden" name="parentSerial" value={selectedParent} />
          <input type="hidden" name="componentSerialsJson" value={JSON.stringify(selectedComponents)} />
          {initialRequestId && <input type="hidden" name="requestId" value={initialRequestId} />}
          {initialConsumerAccountId && <input type="hidden" name="consumerAccountId" value={initialConsumerAccountId} />}

          <div>
            <label htmlFor="combo-integrator" className="font-semibold text-[var(--color-text-primary)] block mb-1">1. Integrador Destinatário:</label>
            <select id="combo-integrator" name="integratorOrgId" value={selectedIntegrator} onChange={(event) => setSelectedIntegrator(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2">
              <option value="">Selecione o integrador...</option>
              {integrators.map((integrator) => (<option key={integrator.id} value={integrator.id}>{integrator.name}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor="combo-totem" className="font-semibold text-[var(--color-text-primary)] block mb-1">2. Equipamento Principal:</label>
            <select id="combo-totem" value={selectedParent} onChange={(event) => setSelectedParent(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2 font-mono">
              <option value="">Selecione o equipamento...</option>
              {readyStock.filter((equipment) => !equipment.parentInventoryId).map((equipment) => (<option key={equipment.id} value={equipment.serialNumber}>{equipment.serialNumber} — {equipment.product.name}</option>))}
            </select>
          </div>

          {selectedParent && (
            <div>
              <span className="font-semibold text-[var(--color-text-primary)] block mb-1">3. Selecione as Câmeras ({selectedComponents.length} selecionadas):</span>
              <AssembleComboComponentList availableComponents={availableComponents} selectedComponents={selectedComponents} onToggle={toggleComponent} />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">Cancelar</button>
            <button type="submit" disabled={isPending || !selectedParent || selectedComponents.length === 0} className="px-4 py-1.5 rounded bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {isPending ? 'Montando e Despachando...' : 'Montar & Despachar Personalização'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

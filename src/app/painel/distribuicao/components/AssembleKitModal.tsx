'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { assembleKitAction } from '@/modules/equipment/server/kit-actions';
import { initialKitActionState } from '@/modules/equipment/domain/kit-types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { AssembleKitComponentList } from './AssembleKitComponentList';
import { AssembleKitFormFooter } from './AssembleKitFormFooter';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly initialIntegratorOrgId?: string;
  readonly initialRequestId?: string;
  readonly initialConsumerAccountId?: string;
  readonly initialConsumerName?: string;
  readonly requiredCamerasCount?: number;
};

export function AssembleKitModal({
  isOpen, onClose, onSuccess, readyStock, integrators,
  initialIntegratorOrgId, initialRequestId, initialConsumerAccountId, initialConsumerName, requiredCamerasCount,
}: ModalProps) {
  const [state, formAction, isPending] = useActionState(assembleKitAction, initialKitActionState);
  const [selectedParent, setSelectedParent] = useState('');
  const [selectedComponents, setSelectedComponents] = useState<readonly string[]>([]);
  const [selectedIntegrator, setSelectedIntegrator] = useState(initialIntegratorOrgId ?? '');

  useEffect(() => { if (initialIntegratorOrgId) setSelectedIntegrator(initialIntegratorOrgId); }, [initialIntegratorOrgId]);
  useEffect(() => { if (state.ok) { onSuccess?.(); onClose(); } }, [state, onSuccess, onClose]);

  const toggleComponent = (serial: string) => {
    setSelectedComponents((prev) => prev.includes(serial) ? prev.filter((candidateSerial) => candidateSerial !== serial) : [...prev, serial]);
  };
  const availableComponents = readyStock.filter((equipment) => equipment.serialNumber !== selectedParent && !equipment.parentInventoryId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="📦 Montar & Despachar Kit"
      description="Cruze os seriais do equipamento e das câmeras para envio montado."
    >
      <div className="flex flex-col gap-4 text-xs">
        {initialConsumerName && (
          <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3 text-[var(--status-info-text)]">
            <span className="font-bold block">🎯 Atendimento ao Cliente:</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{initialConsumerName}</span>
            {requiredCamerasCount && <span className="block text-[11px] mt-0.5 text-[var(--status-info-text)]">Demanda solicitada: <strong>{requiredCamerasCount} câmera(s)</strong></span>}
          </div>
        )}

        {state.message && (
          <div className={`p-2.5 rounded text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>{state.message}</div>
        )}

        <form action={formAction} className="flex flex-col gap-3.5">
          <input type="hidden" name="parentSerial" value={selectedParent} />
          <input type="hidden" name="componentSerialsJson" value={JSON.stringify(selectedComponents)} />
          {initialRequestId && <input type="hidden" name="requestId" value={initialRequestId} />}
          {initialConsumerAccountId && <input type="hidden" name="consumerAccountId" value={initialConsumerAccountId} />}

          <div>
            <label htmlFor="kit-integrator" className="font-semibold text-[var(--color-text-primary)] block mb-1">1. Integrador Destinatário:</label>
            <select id="kit-integrator" name="integratorOrgId" value={selectedIntegrator} onChange={(event) => setSelectedIntegrator(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2">
              <option value="">Selecione o integrador...</option>
              {integrators.map((integrator) => (<option key={integrator.id} value={integrator.id}>{integrator.name}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor="kit-totem" className="font-semibold text-[var(--color-text-primary)] block mb-1">2. Equipamento Principal:</label>
            <select id="kit-totem" value={selectedParent} onChange={(event) => setSelectedParent(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2 font-mono">
              <option value="">Selecione o equipamento...</option>
              {readyStock.filter((equipment) => !equipment.parentInventoryId).map((equipment) => (<option key={equipment.id} value={equipment.serialNumber}>{equipment.serialNumber} — {equipment.product.name}</option>))}
            </select>
          </div>

          {selectedParent && (
            <div>
              <span className="font-semibold text-[var(--color-text-primary)] block mb-1">3. Selecione as Câmeras ({selectedComponents.length} selecionadas):</span>
              <AssembleKitComponentList availableComponents={availableComponents} selectedComponents={selectedComponents} onToggle={toggleComponent} />
            </div>
          )}

          <AssembleKitFormFooter
            isPending={isPending}
            canSubmit={Boolean(selectedParent) && selectedComponents.length > 0}
            onClose={onClose}
          />
        </form>
      </div>
    </Modal>
  );
}

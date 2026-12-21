'use client';

import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { AssembleKitComponentList } from './AssembleKitComponentList';
import { AssembleKitFormFooter } from './AssembleKitFormFooter';

type Props = {
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly integrators: readonly IntegratorOptionDto[];
  readonly parents: readonly EquipmentItemDto[];
  readonly components: readonly EquipmentItemDto[];
  readonly selectedIntegrator: string;
  readonly selectedParent: string;
  readonly selectedComponents: readonly string[];
  readonly effectiveCamCount?: number;
  readonly initialRequestId?: string;
  readonly initialConsumerAccountId?: string;
  readonly onIntegratorChange: (value: string) => void;
  readonly onParentChange: (value: string) => void;
  readonly onToggleComponent: (serial: string) => void;
  readonly onClose: () => void;
};

function checkHasValidCameras(selectedCount: number, requiredCount?: number): boolean {
  if (requiredCount) return selectedCount === requiredCount;
  return selectedCount > 0;
}

function getCameraCountLabel(selectedCount: number, requiredCount?: number): string {
  return requiredCount ? `${selectedCount}/${requiredCount}` : `${selectedCount}`;
}

export function AssembleKitSelectionForm({
  formAction, isPending, integrators, parents, components, selectedIntegrator, selectedParent,
  selectedComponents, effectiveCamCount, initialRequestId, initialConsumerAccountId,
  onIntegratorChange, onParentChange, onToggleComponent, onClose,
}: Props) {
  const canSubmit = Boolean(selectedParent) && checkHasValidCameras(selectedComponents.length, effectiveCamCount);
  const cameraLabel = getCameraCountLabel(selectedComponents.length, effectiveCamCount);

  return (
    <form action={formAction} className="flex flex-col gap-3.5">
      <input type="hidden" name="parentSerial" value={selectedParent} />
      <input type="hidden" name="componentSerialsJson" value={JSON.stringify(selectedComponents)} />
      {initialRequestId && <input type="hidden" name="requestId" value={initialRequestId} />}
      {initialConsumerAccountId && <input type="hidden" name="consumerAccountId" value={initialConsumerAccountId} />}
      <div>
        <label htmlFor="kit-integrator" className="font-semibold text-[var(--color-text-primary)] block mb-1">1. Integrador Destinatário:</label>
        <select id="kit-integrator" name="integratorOrgId" value={selectedIntegrator} onChange={(event) => onIntegratorChange(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2">
          <option value="">Selecione o integrador...</option>
          {integrators.map((integrator) => (<option key={integrator.id} value={integrator.id}>{integrator.name}</option>))}
        </select>
      </div>
      <div>
        <label htmlFor="kit-totem" className="font-semibold text-[var(--color-text-primary)] block mb-1">2. Equipamento Principal:</label>
        <select id="kit-totem" value={selectedParent} onChange={(event) => onParentChange(event.target.value)} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2 font-mono">
          <option value="">Selecione o equipamento...</option>
          {parents.map((equipment) => (<option key={equipment.id} value={equipment.serialNumber}>{equipment.serialNumber} — {equipment.product.name}</option>))}
        </select>
      </div>
      {selectedParent && (
        <div>
          <span className="font-semibold text-[var(--color-text-primary)] block mb-1">3. Selecione as Câmeras ({cameraLabel} selecionadas):</span>
          <AssembleKitComponentList availableComponents={components} selectedComponents={selectedComponents} onToggle={onToggleComponent} />
        </div>
      )}
      <AssembleKitFormFooter isPending={isPending} canSubmit={canSubmit} onClose={onClose} />
    </form>
  );
}

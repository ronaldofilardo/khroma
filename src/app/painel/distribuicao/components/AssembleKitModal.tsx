'use client';

import { Modal } from '@/design-system/primitives/modal';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { AssembleKitContextCard } from './AssembleKitContextCard';
import { AssembleKitSelectionForm } from './AssembleKitSelectionForm';
import { AssembleKitShortagePanel } from './AssembleKitShortagePanel';
import { useAssembleKitModalState } from './useAssembleKitModalState';

type ModalProps = {
  readonly isOpen: boolean; readonly onClose: () => void; readonly onSuccess?: () => void;
  readonly readyStock: readonly EquipmentItemDto[]; readonly inTransitStock?: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[]; readonly kitTarget?: EquipmentRequestDto;
  readonly canEscalate?: boolean; readonly initialSelectedSerials?: readonly string[];
  readonly initialIntegratorOrgId?: string; readonly initialRequestId?: string;
  readonly initialConsumerAccountId?: string; readonly initialConsumerName?: string; readonly requiredCamerasCount?: number;
};

function WaitingSyncCard({ onClose }: { readonly onClose: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded border border-[var(--border-default)] border-l-2 border-l-[var(--status-info-text)] bg-[var(--surface-card)] p-4 text-xs text-[var(--text-primary)]">
      <p className="font-semibold">Sincronizando estoque recém-recebido… Aguarde um instante ou feche e reabra a montagem.</p>
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 font-semibold text-[var(--color-text-secondary)]">Fechar</button>
      </div>
    </div>
  );
}

export function AssembleKitModal({
  isOpen, onClose, onSuccess, readyStock, inTransitStock = [], integrators, kitTarget, canEscalate = false,
  initialSelectedSerials, initialIntegratorOrgId, initialRequestId, initialConsumerAccountId, initialConsumerName, requiredCamerasCount,
}: ModalProps) {
  const modal = useAssembleKitModalState({
    readyStock, inTransitStock, kitTarget, initialSelectedSerials,
    initialIntegratorOrgId, requiredCamerasCount, onSuccess, onClose,
  });
  const toneClass = modal.state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]';

  return (
    <Modal isOpen={isOpen} onClose={onClose} confirmOnDismiss={false} size="lg" title="Montar & Despachar Kit" description="Cruze os seriais do equipamento e das câmeras para envio montado.">
      <div className="flex flex-col gap-4 text-xs">
        <AssembleKitContextCard kitTarget={kitTarget} consumerName={initialConsumerName} requiredCamerasCount={modal.effectiveCamCount} />
        {modal.state.message && <div className={`p-2.5 rounded text-xs font-semibold ${toneClass}`}>{modal.state.message}</div>}
        {modal.mode === 'waiting' && <WaitingSyncCard onClose={onClose} />}
        {modal.mode === 'blocked' && kitTarget && modal.breakdown && (
          <AssembleKitShortagePanel requestId={kitTarget.id} breakdown={modal.breakdown} canEscalate={canEscalate} onClose={onClose} onSuccess={onSuccess} />
        )}
        {modal.mode === 'form' && (
          <>
            {modal.breakdown?.hasShortage && kitTarget && (
              <AssembleKitShortagePanel requestId={kitTarget.id} breakdown={modal.breakdown} canEscalate={canEscalate} compact={true} onClose={onClose} onSuccess={onSuccess} />
            )}
            <AssembleKitSelectionForm
              formAction={modal.formAction} isPending={modal.isPending} integrators={integrators} parents={modal.parents} components={modal.components}
              selectedIntegrator={modal.selectedIntegrator} selectedParent={modal.selectedParent} selectedComponents={modal.selectedComponents}
              effectiveCamCount={modal.effectiveCamCount} initialRequestId={initialRequestId} initialConsumerAccountId={initialConsumerAccountId}
              onIntegratorChange={modal.setSelectedIntegrator} onParentChange={modal.setSelectedParent} onToggleComponent={modal.toggleComponent} onClose={onClose}
            />
          </>
        )}
      </div>
    </Modal>
  );
}

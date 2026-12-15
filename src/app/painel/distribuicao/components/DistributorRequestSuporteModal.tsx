'use client';

import { useActionState, useEffect } from 'react';
import { createEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { Modal } from '@/design-system/primitives/modal';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';
import { DistributorRequestSuporteForm, type InitialRequestData } from './DistributorRequestSuporteForm';

export type { InitialRequestData };

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
  readonly products: readonly { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null }[];
  readonly initialData?: InitialRequestData | null;
};

export function DistributorRequestSuporteModal({ isOpen, onClose, onSuccess, products, initialData }: ModalProps) {
  const [state, formAction, isPending] = useActionState(createEquipmentRequestAction, initialRequestActionState);

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state, onSuccess, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="md"
      title="Solicitar Remessa ao Suporte Khroma"
      description="Peça equipamentos diretamente à fábrica/suporte central para recompor seu estoque de distribuição."
    >
      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      <DistributorRequestSuporteForm
        formAction={formAction}
        isPending={isPending}
        products={products}
        initialData={initialData}
        onClose={onClose}
      />
    </Modal>
  );
}

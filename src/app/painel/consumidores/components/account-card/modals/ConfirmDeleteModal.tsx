'use client';

import type { FC } from 'react';
import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { deleteContractItemAction } from '@/app/painel/consumidores/contract-item-maintenance-actions';
import type { ConfirmDeleteModalProps } from '@/app/painel/consumidores/types/account-card-props';
import { ModalBase } from './ModalBase';

export const ConfirmDeleteModal: FC<ConfirmDeleteModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <ConfirmDeleteModalContent {...props} />;
};

const ConfirmDeleteModalContent: FC<ConfirmDeleteModalProps> = ({
  asset,
  childCount,
  isOpen,
  onClose,
}) => {
  const [state, formAction, pending] = useActionState(deleteContractItemAction, initialFormState);

  useEffect(() => {
    if (state.ok) {
      onClose();
    }
  }, [state.ok, onClose]);

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="🗑️ Confirmar Remoção do Ativo"
      description="Esta ação remove definitivamente o item e seus serviços associados deste consumidor."
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        {asset && (
          <>
            <input type="hidden" name="itemId" value={asset.id} />

            <div className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3.5 text-sm text-[var(--status-danger-text)]">
              <p className="font-semibold text-[var(--status-danger-text)]">
                Tem certeza que deseja remover este item?
              </p>
              <p className="mt-1.5 text-xs text-[var(--status-danger-text)]">
                <strong>{asset.description}</strong> ({asset.productLabel})
                {asset.serialNumber && ` — S/N: ${asset.serialNumber}`}
              </p>
              {childCount > 0 && (
                <div className="mt-2.5 rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-2 text-xs font-medium text-[var(--status-danger-text)]">
                  ⚠️ <strong>Atenção:</strong> Este equipamento possui{' '}
                  <strong>{childCount} serviço(s) acoplado(s)</strong> que também serão
                  desvinculados/removidos em conjunto.
                </div>
              )}
              <p className="mt-2 text-[11px] text-[var(--status-danger-text)]">
                Esta ação é definitiva. As mensalidades e o total a pagar deste consumidor serão recalculados imediatamente.
              </p>
            </div>

            <FormFeedback ok={state.ok} message={state.message} />

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-default)]">
              <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className="bg-[var(--status-danger-text)] hover:bg-[var(--status-danger-text)] text-[var(--text-inverse)] font-medium"
              >
                {pending ? 'Removendo…' : 'Sim, Remover Definitivamente'}
              </Button>
            </div>
          </>
        )}
      </form>
    </ModalBase>
  );
};
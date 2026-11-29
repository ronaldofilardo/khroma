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

            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
              <p className="font-semibold text-rose-100">
                Tem certeza que deseja remover este item?
              </p>
              <p className="mt-1.5 text-xs text-rose-300">
                <strong>{asset.description}</strong> ({asset.productLabel})
                {asset.serialNumber && ` — S/N: ${asset.serialNumber}`}
              </p>
              {childCount > 0 && (
                <div className="mt-2.5 rounded border border-rose-500/40 bg-rose-950/40 p-2 text-xs font-medium text-rose-200">
                  ⚠️ <strong>Atenção:</strong> Este equipamento possui{' '}
                  <strong>{childCount} serviço(s) acoplado(s)</strong> que também serão
                  desvinculados/removidos em conjunto.
                </div>
              )}
              <p className="mt-2 text-[11px] text-rose-300">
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
                className="bg-rose-600 hover:bg-rose-700 text-white font-medium"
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
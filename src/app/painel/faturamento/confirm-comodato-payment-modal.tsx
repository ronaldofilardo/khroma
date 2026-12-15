'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { confirmComodatoPaymentAction } from './comodato-actions';

type Props = {
  readonly installmentId: string | null;
  readonly onClose: () => void;
};

export function ConfirmComodatoPaymentModal({ installmentId, onClose }: Props) {
  const [state, formAction, isPending] = useActionState(
    confirmComodatoPaymentAction,
    initialFormState,
  );

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => onClose(), 800);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={Boolean(installmentId)}
      onClose={onClose}
      confirmOnDismiss={false}
      role="alertdialog"
      size="md"
      title="Confirmar Pagamento da 1ª Parcela (Comodato)"
      description="O integrador informou o pagamento do boleto do equipamento. Confirme para quitar a 1ª parcela e liberar o despacho."
    >
      {installmentId && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="installmentId" value={installmentId} />
          <div>
            <label htmlFor="comodatoReason" className="block text-xs font-medium text-[var(--text-secondary)]">
              Motivo / Comprovante (mín. 5 caracteres)
            </label>
            <textarea
              id="comodatoReason"
              name="reason"
              rows={3}
              required
              minLength={5}
              placeholder="Ex.: Pagamento compensado e validado pelo financeiro..."
              className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          {!state.ok && state.message !== '' && (
            <div className="rounded bg-[var(--status-danger-surface)] p-2 text-xs text-[var(--status-danger-text)]">{state.message}</div>
          )}
          {state.ok && (
            <div className="rounded bg-[var(--status-active-surface)] p-2 text-xs text-[var(--status-active-text)]">{state.message}</div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="solid" disabled={isPending}>
              {isPending ? 'Confirmando...' : 'Confirmar e Liberar'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

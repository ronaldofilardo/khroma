'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { initialFormState } from '@/lib/form-state';
import { confirmActivationPaymentAction } from './actions';

type Props = {
  readonly chargeId: string | null;
  readonly onClose: () => void;
};

export function ConfirmActivationModal({ chargeId, onClose }: Props) {
  const [state, formAction, isPending] = useActionState(
    confirmActivationPaymentAction,
    initialFormState,
  );

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => onClose(), 800);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  if (!chargeId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-[var(--text-primary)]">Ativar Licença</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          O integrador informou o pagamento da 1ª licença. Confirme para quitar a cobrança e ativar
          os equipamentos e serviços vinculados à conta.
        </p>

        <form action={formAction} className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="chargeId" value={chargeId} />

          <div>
            <label htmlFor="reason" className="block text-xs font-medium text-[var(--text-secondary)]">
              Motivo obrigatório (mín. 10 caracteres)
            </label>
            <textarea
              id="reason"
              name="reason"
              rows={3}
              required
              minLength={10}
              placeholder="Ex.: Comprovante de transferência bancária validado pelo suporte..."
              className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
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
              {isPending ? 'Ativando...' : 'Ativar Licença'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

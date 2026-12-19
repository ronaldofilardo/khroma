'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { confirmActivationPaymentAction } from './actions';

type Props = {
  readonly chargeId: string | null;
  readonly onClose: () => void;
};

export function ConfirmActivationModal({ chargeId, onClose }: Props) {
  const [bypassEnabled, setBypassEnabled] = useState(false);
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

  return (
    <Modal
      isOpen={Boolean(chargeId)}
      onClose={onClose}
      confirmOnDismiss={false}
      role="alertdialog"
      size="md"
      title="Ativar Licença"
      description="O integrador informou o pagamento da 1ª licença. Equipamentos sem check-in de geolocalização ficam retidos em AGUARDANDO_LOCALIZACAO até o check-in ou exceção justificada."
    >
      {chargeId && (
        <form action={formAction} className="flex flex-col gap-4">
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

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input type="checkbox" checked={bypassEnabled} onChange={(ev) => setBypassEnabled(ev.target.checked)} />
            Liberar ativação sem check-in GPS (exceção justificada)
          </label>

          {bypassEnabled && (
            <div>
              <label htmlFor="locationBypassReason" className="block text-xs font-medium text-[var(--status-pending-text)]">
                Justificativa da exceção de geolocalização (mín. 10 caracteres)
              </label>
              <textarea
                id="locationBypassReason"
                name="locationBypassReason"
                rows={2}
                required
                minLength={10}
                placeholder="Ex.: Local em subsolo sem sinal GPS; conferência realizada via QR..."
                className="mt-1 w-full rounded border border-[var(--status-pending-border)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)] focus:outline-none"
              />
            </div>
          )}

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
      )}
    </Modal>
  );
}

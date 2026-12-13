'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { sendActivationBoletoAction } from './actions';

type Props = {
  readonly chargeId: string | null;
  readonly onClose: () => void;
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Etapa 2 do fluxo manual: envio do boleto com o vencimento definido aqui (P4). */
export function SendActivationBoletoModal({ chargeId, onClose }: Props) {
  const [state, formAction, isPending] = useActionState(
    sendActivationBoletoAction,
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
      size="md"
      title="Enviar Boleto da 1ª Licença"
      description="O vencimento é definido neste envio. A licença só é liberada depois que o integrador informar o pagamento e o SUPORTE confirmar a ativação."
    >
      {chargeId && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="chargeId" value={chargeId} />

          <div>
            <label htmlFor="dueDate" className="block text-xs font-medium text-[var(--text-secondary)]">
              Vencimento do boleto
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              required
              suppressHydrationWarning
              defaultValue={todayIsoDate()}
              className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reference" className="block text-xs font-medium text-[var(--text-secondary)]">
              Referência do boleto (opcional)
            </label>
            <input
              id="reference"
              name="reference"
              maxLength={120}
              placeholder="Ex.: nosso número 12345"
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
              {isPending ? 'Enviando...' : 'Enviar Boleto'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

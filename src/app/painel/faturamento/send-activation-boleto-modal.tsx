'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Modal } from '@/design-system/primitives/modal';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialFormState } from '@/lib/form-state';
import { sendActivationBoletoAction } from './actions';
import { Label } from '@/design-system/typography/label';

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

  const submitDisabled = isPending || state.ok;

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => onClose(), 800);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={Boolean(chargeId)}
      onClose={() => !isPending && onClose()}
      confirmOnDismiss={false}
      size="md"
      title="Enviar Boleto da 1ª Licença"
      description="O vencimento é definido neste envio. A licença só é liberada depois que o integrador informar o pagamento e o SUPORTE confirmar a ativação."
    >
      {chargeId && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="chargeId" value={chargeId} />

          <div>
            <Label htmlFor="dueDate" size="xs" className="text-[var(--text-secondary)]">
              Vencimento do boleto
            </Label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              required
              suppressHydrationWarning
              defaultValue={todayIsoDate()}
              className={`mt-1 ${INPUT_CLASS}`}
            />
          </div>

          <div>
            <Label htmlFor="reference" size="xs" className="text-[var(--text-secondary)]">
              Referência do boleto (opcional)
            </Label>
            <input
              id="reference"
              name="reference"
              maxLength={120}
              placeholder="Ex.: nosso número 12345"
              className={`mt-1 ${INPUT_CLASS}`}
            />
          </div>

          <FormFeedback ok={state.ok} message={state.message} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="solid" disabled={submitDisabled} aria-busy={isPending}>
              {isPending ? 'Enviando…' : state.ok ? 'Enviado' : 'Enviar Boleto'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Modal } from '@/design-system/primitives/modal';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialFormState } from '@/lib/form-state';
import { confirmComodatoPaymentAction } from './comodato-actions';
import { Label } from '@/design-system/typography/label';

type Props = {
  readonly installmentId: string | null;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
};

export function ConfirmComodatoPaymentModal({ installmentId, onClose, onSuccess }: Props) {
  const [state, formAction, isPending] = useActionState(
    confirmComodatoPaymentAction,
    initialFormState,
  );
  const submitDisabled = isPending || state.ok;
  const handledStateRef = useRef(state);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (!state.ok || handledStateRef.current === state) return;
    handledStateRef.current = state;
    onSuccessRef.current?.();
    const timer = setTimeout(() => onClose(), 800);
    return () => clearTimeout(timer);
  }, [state, onClose]);

  return (
    <Modal
      isOpen={Boolean(installmentId)}
      onClose={() => !isPending && onClose()}
      confirmOnDismiss={false}
      role="alertdialog"
      size="md"
      title="Confirmar Pagamento da Parcela (Comodato)"
      description="O integrador informou o pagamento da parcela de comodato. Confirme para quitar esta parcela."
    >
      {installmentId && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="installmentId" value={installmentId} />
          <div>
            <Label htmlFor="comodatoReason" size="xs" className="text-[var(--text-secondary)]">
              Motivo / Comprovante (mín. 5 caracteres)
            </Label>
            <textarea
              id="comodatoReason"
              name="reason"
              rows={3}
              required
              minLength={5}
              placeholder="Ex.: Pagamento compensado e validado pelo financeiro…"
              className={`mt-1 ${INPUT_CLASS}`}
            />
          </div>
          <FormFeedback ok={state.ok} message={state.message} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" variant="solid" disabled={submitDisabled} aria-busy={isPending}>
              {isPending ? 'Confirmando…' : state.ok ? 'Confirmado' : 'Confirmar Quitação'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

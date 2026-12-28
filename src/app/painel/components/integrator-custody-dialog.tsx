'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { placeIntegratorInCustodyAction } from '@/app/painel/actions/integrator-custody-actions';
import { initialFormState } from '@/lib/form-state';

/** Modal canônico (role=alertdialog) para colocar carteira de integrador em custódia. */
export function IntegratorCustodyDialog({
  integratorId,
  integratorName,
}: {
  readonly integratorId: string;
  readonly integratorName: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    placeIntegratorInCustodyAction,
    initialFormState,
  );

  return (
    <>
      <Button size="sm" variant="outline" className="text-xs" onClick={() => setIsOpen(true)}>
        Custódia rápida
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        role="alertdialog"
        size="md"
        confirmOnDismiss={false}
        title={`Colocar ${integratorName} em custódia`}
        description="Desliga os acessos do integrador e coloca a carteira em custódia do SUPORTE para delegação, sem interromper os consumidores finais."
      >
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="integratorOrganizationId" value={integratorId} />
          <div>
            <Label htmlFor={`custody-reason-${integratorId}`}>Motivo da custódia</Label>
            <textarea
              id={`custody-reason-${integratorId}`}
              name="reason"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              placeholder="Ex: Integrador encerrou operação na região."
              defaultValue={state.values?.['reason']}
              className={INPUT_CLASS}
            />
            <FieldError message={state.fieldErrors?.['reason']?.[0]} />
          </div>

          <FormFeedback ok={state.ok} message={state.message} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsOpen(false)}>
              Fechar
            </Button>
            <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>
              {pending ? 'Processando…' : 'Confirmar custódia'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

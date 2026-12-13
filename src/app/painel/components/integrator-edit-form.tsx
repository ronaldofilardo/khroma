'use client';

import { useEffect, useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { updateIntegratorAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import {
  type IntegratorItem,
  type ManagerOption,
  ManagerSelectField,
  PaymentFlowField,
} from './integrator-fields';
import { SettlementDayField } from './integrator-settlement-field';

export function IntegratorEditForm({
  integrator,
  managers,
  isSupport,
  onSuccess,
}: {
  readonly integrator: IntegratorItem;
  readonly managers: readonly ManagerOption[];
  readonly isSupport: boolean;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(updateIntegratorAction, initialFormState);
  const titularUser = integrator.users[0];
  const selectedPaymentFlow = integrator.paymentFlow ?? 'DIRETO';

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={integrator.id} />

      <div>
        <Label htmlFor="edit-int-name">Nome da Empresa do Integrador</Label>
        <input
          id="edit-int-name"
          name="name"
          required
          defaultValue={integrator.name}
          className={INPUT_CLASS}
        />
      </div>

      {isSupport && managers.length > 0 && (
        <ManagerSelectField
          managers={managers}
          defaultValue={integrator.managerId ?? ''}
        />
      )}

      <div>
        <Label htmlFor="edit-int-fullname">Nome do Titular / Responsável</Label>
        <input
          id="edit-int-fullname"
          name="fullName"
          required
          defaultValue={titularUser?.fullName ?? ''}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <Label htmlFor="edit-int-email">E-mail de Acesso</Label>
        <input
          id="edit-int-email"
          name="email"
          type="email"
          required
          defaultValue={titularUser?.email ?? ''}
          className={INPUT_CLASS}
        />
      </div>

      <SettlementDayField
        idPrefix="edit-int"
        error={state.fieldErrors?.['settlementDay']?.[0]}
      />

      <PaymentFlowField selectedFlow={selectedPaymentFlow} />

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar Alterações'}
      </Button>
    </form>
  );
}

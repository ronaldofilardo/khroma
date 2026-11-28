'use client';

import { useEffect, useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { createIntegratorAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';
import { ManagerCompanyFields } from './manager-company-fields';
import {
  type ManagerOption,
  ManagerSelectField,
  PaymentFlowField,
} from './integrator-fields';
import { IntegratorUserFields } from './integrator-user-fields';

export function IntegratorCreateForm({
  managers,
  isSupport,
  onSuccess,
}: {
  readonly managers: readonly ManagerOption[];
  readonly isSupport: boolean;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createIntegratorAction, initialFormState);
  const [statusBlocked, setStatusBlocked] = useState(false);
  const values: Record<string, string> = state.values ?? {};
  const fieldErrors: Record<string, readonly string[]> = state.fieldErrors ?? {};
  const selectedPaymentFlow = values['paymentFlow'] ?? 'DIRETO';

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <ManagerCompanyFields
        idPrefix="int"
        namePlaceholder="Ex: Alfa Segurança Eletrônica"
        values={values}
        documentError={fieldErrors['document']?.[0]}
        onStatusBlockedChange={setStatusBlocked}
      />

      {isSupport && managers.length > 0 && (
        <ManagerSelectField managers={managers} defaultValue={values['managerOrganizationId']} />
      )}

      <PaymentFlowField selectedFlow={selectedPaymentFlow} />
      <IntegratorUserFields values={values} fieldErrors={fieldErrors} />
      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" disabled={pending || statusBlocked}>
        {pending ? 'Cadastrando...' : 'Cadastrar Integrador'}
      </Button>
    </form>
  );
}

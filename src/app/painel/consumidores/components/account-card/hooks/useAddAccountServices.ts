'use client';

import { startTransition, useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { addAccountServicesAction } from '@/app/painel/consumidores/contract-item-add-services-action';
import { buildFormData } from './form-data';

export function useAddAccountServices() {
  const [state, formAction, pending] = useActionState(addAccountServicesAction, initialFormState);

  const submit = (payload: {
    readonly consumerAccountId: string;
    readonly parentItemId?: string;
    readonly serviceIds: readonly string[];
  }) => {
    startTransition(() => {
      formAction(buildFormData(payload));
    });
  };

  return {
    state,
    formAction,
    pending,
    submit,
    isSuccess: state.ok,
    message: state.message,
    fieldErrors: state.fieldErrors,
  };
}

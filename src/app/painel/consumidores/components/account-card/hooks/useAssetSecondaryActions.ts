'use client';

import { startTransition, useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { updateDueDayAction } from '@/app/painel/consumidores/consumer-account-actions';
import { requestNonKhromaEquipmentAction } from '@/app/painel/consumidores/non-khroma-equipment-actions';
import { buildFormData } from './form-data';

export function useDueDay() {
  const [state, formAction, pending] = useActionState(updateDueDayAction, initialFormState);

  const submit = (accountId: string, dueDay: string) => {
    startTransition(() => {
      formAction(buildFormData({ consumerAccountId: accountId, dueDay }));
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

export function useRequestNonKhromaEquipment() {
  const [state, formAction, pending] = useActionState(requestNonKhromaEquipmentAction, initialFormState);

  const submit = (data: {
    readonly consumerAccountId: string;
    readonly name: string;
    readonly manufacturer: string;
    readonly suggestedCode: string;
    readonly serialNumber: string;
    readonly installationLocation: string;
    readonly serviceIds: readonly string[];
    readonly technicalRequirementConfirmed: boolean;
    readonly description: string;
  }) => {
    startTransition(() => {
      formAction(buildFormData(data));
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

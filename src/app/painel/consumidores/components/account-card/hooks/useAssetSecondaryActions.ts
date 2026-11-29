'use client';

import { startTransition, useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { updateDueDayAction } from '@/app/painel/consumidores/consumer-account-actions';
import { requestNonKhromaEquipmentAction } from '@/app/painel/consumidores/non-khroma-equipment-actions';

function toFormData(data: Record<string, unknown>): FormData {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.set(key, String(value));
    }
  });
  return formData;
}

export function useDueDay() {
  const [state, formAction, pending] = useActionState(updateDueDayAction, initialFormState);

  const submit = (accountId: string, dueDay: string) => {
    startTransition(() => {
      formAction(toFormData({ consumerAccountId: accountId, dueDay }));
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
    readonly serviceId: string;
    readonly description: string;
  }) => {
    startTransition(() => {
      formAction(toFormData(data));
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

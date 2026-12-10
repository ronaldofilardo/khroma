'use client';

import { startTransition, useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { requestNonKhromaEquipmentAction } from '@/app/painel/consumidores/non-khroma-equipment-actions';
import { buildFormData } from './form-data';

export function useRequestNonKhromaEquipment() {
  const [state, formAction, pending] = useActionState(requestNonKhromaEquipmentAction, initialFormState);

  const submit = (data: {
    readonly consumerAccountId: string;
    readonly name: string;
    readonly manufacturer: string;
    readonly serialNumber: string;
    readonly installationLocation: string;
    readonly serviceIds: readonly string[];
    readonly technicalRequirementConfirmed: boolean;
    readonly marginPercent?: number;
    readonly includeProductsInMargin?: boolean;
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

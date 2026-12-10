'use client';

import { startTransition, useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import { createContractItemAction } from '@/app/painel/consumidores/contract-item-link-actions';
import {
  deleteContractItemAction,
  updateContractItemAction,
} from '@/app/painel/consumidores/contract-item-maintenance-actions';
import { buildFormData } from './form-data';

export function useCreateContractItem() {
  const [state, formAction, pending] = useActionState(createContractItemAction, initialFormState);

  const submit = (data: {
    readonly consumerAccountId: string;
    readonly productId: string;
    readonly description: string;
    readonly serialNumber: string;
    readonly serviceIds: readonly string[];
    readonly parentItemId?: string;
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

export function useUpdateContractItem() {
  const [state, formAction, pending] = useActionState(updateContractItemAction, initialFormState);

  const submit = (data: {
    readonly itemId: string;
    readonly description: string;
    readonly serialNumber: string;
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

export function useDeleteContractItem() {
  const [state, formAction, pending] = useActionState(deleteContractItemAction, initialFormState);

  const submit = (itemId: string) => {
    startTransition(() => {
      formAction(buildFormData({ itemId }));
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

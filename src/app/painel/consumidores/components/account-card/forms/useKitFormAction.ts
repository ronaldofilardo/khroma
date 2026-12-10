'use client';

import { useActionState, useEffect } from 'react';
import { initialFormState } from '@/lib/form-state';
import { createEquipmentKitAction } from '@/app/painel/consumidores/kit-actions';
import { appendToEquipmentKitAction } from '@/app/painel/consumidores/kit-append-action';

/** Alterna o `useActionState` entre criação de novo kit e adição incremental. */
export function useKitFormAction(isAppendMode: boolean, onSuccess: () => void) {
  const [createState, createAction, createPending] = useActionState(
    createEquipmentKitAction,
    initialFormState,
  );
  const [appendState, appendAction, appendPending] = useActionState(
    appendToEquipmentKitAction,
    initialFormState,
  );

  const state = isAppendMode ? appendState : createState;
  const formAction = isAppendMode ? appendAction : createAction;
  const pending = isAppendMode ? appendPending : createPending;

  useEffect(() => {
    if (createState.ok || appendState.ok) onSuccess();
  }, [createState.ok, appendState.ok, onSuccess]);

  return { state, formAction, pending };
}

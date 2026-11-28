'use client';

import { useEffect, useActionState, useState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { createManagerAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';
import { ManagerCompanyFields } from './manager-company-fields';
import { ManagerRegionalFields } from './manager-regional-fields';
import { ManagerUserFields } from './manager-user-fields';

export function ManagerCreateForm({ onSuccess }: { readonly onSuccess?: () => void }) {
  const [state, formAction, pending] = useActionState(createManagerAction, initialFormState);
  const [statusBlocked, setStatusBlocked] = useState(false);
  const values = state.values;
  const isDistributorChecked = values?.['isDistributor'] !== undefined;

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <ManagerCompanyFields
        values={values}
        documentError={state.fieldErrors?.['document']?.[0]}
        onStatusBlockedChange={setStatusBlocked}
      />

      <ManagerRegionalFields values={values} />
      <ManagerUserFields values={values} fieldErrors={state.fieldErrors} />

      <div className="flex items-center gap-2">
        <input
          id="mgr-dist"
          name="isDistributor"
          type="checkbox"
          defaultChecked={isDistributorChecked}
          className="h-4 w-4"
        />
        <Label htmlFor="mgr-dist">Habilitar flag de Distribuidor (isDistributor)</Label>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" disabled={pending || statusBlocked}>
        {pending ? 'Cadastrando...' : 'Cadastrar Gestor'}
      </Button>
    </form>
  );
}

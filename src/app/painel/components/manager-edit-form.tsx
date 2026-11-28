'use client';

import { useEffect, useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { updateManagerAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { ManagerItem } from './manager-types';
import { ManagerEditRegionalFields } from './manager-edit-regional-fields';

export function ManagerEditForm({
  managerOrg,
  onSuccess,
}: {
  readonly managerOrg: ManagerItem;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(updateManagerAction, initialFormState);
  const titularUser = managerOrg.users[0];
  const ddds = managerOrg.routes?.map((route) => route.ddd).join(', ') ?? '';
  const currentRegion = managerOrg.routes?.[0]?.regionName ?? '';

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={managerOrg.id} />

      <div>
        <Label htmlFor="edit-mgr-name">Nome da Empresa do Gestor</Label>
        <input
          id="edit-mgr-name"
          name="name"
          required
          defaultValue={managerOrg.name}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <Label htmlFor="edit-mgr-fullname">Nome do Titular</Label>
        <input
          id="edit-mgr-fullname"
          name="fullName"
          required
          defaultValue={titularUser?.fullName ?? ''}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <Label htmlFor="edit-mgr-email">E-mail de Acesso</Label>
        <input
          id="edit-mgr-email"
          name="email"
          type="email"
          required
          defaultValue={titularUser?.email ?? ''}
          className={INPUT_CLASS}
        />
      </div>

      <ManagerEditRegionalFields
        commissionPercent={managerOrg.commissionPercent ?? 0}
        regionName={currentRegion}
        assignedDdds={ddds}
      />

      <div className="flex items-center gap-2">
        <input
          id="edit-mgr-dist"
          name="isDistributor"
          type="checkbox"
          defaultChecked={managerOrg.isDistributor}
          className="h-4 w-4"
        />
        <Label htmlFor="edit-mgr-dist">Habilitar flag de Distribuidor (isDistributor)</Label>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar Alterações'}
      </Button>
    </form>
  );
}

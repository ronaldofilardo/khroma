'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { USER_ROLES, type UserRole } from '@/server/session';
import type { FieldErrors } from '@/lib/form-state';
import type { SupportUserOrganizationDto } from '@/modules/hierarchy/server/support-user-management-read';
import { createSupportManagedUserAction } from '@/app/painel/configuracoes/actions/support-user-actions';
import { SupportUserPersonalFields } from './support-user-personal-fields';
import { SupportUserProfileFields } from './support-user-profile-fields';

export function SupportUserCreateForm({
  organizations,
  onSuccess,
}: {
  readonly organizations: readonly SupportUserOrganizationDto[];
  readonly onSuccess: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    createSupportManagedUserAction,
    initialFormState,
  );
  const [role, setRole] = useState<UserRole | ''>('');
  const [organizationId, setOrganizationId] = useState('');
  const fieldErrors: FieldErrors | undefined = state.fieldErrors;

  useEffect(() => {
    if (state.ok) onSuccess();
    if (state.values?.['role'] && USER_ROLES.includes(state.values['role'] as UserRole)) {
      setRole(state.values['role'] as UserRole);
    }
    setOrganizationId(state.values?.['organizationId'] ?? '');
  }, [state.ok, state.values, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <SupportUserPersonalFields values={state.values} fieldErrors={fieldErrors} />
      <SupportUserProfileFields
        organizations={organizations}
        fieldErrors={fieldErrors}
        role={role}
        organizationId={organizationId}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          setOrganizationId('');
        }}
        onOrganizationChange={setOrganizationId}
      />
      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex justify-end border-t border-[var(--border-subtle)] pt-3">
        <Button type="submit" size="sm" disabled={pending || !role || !organizationId}>
          {pending ? 'Cadastrando…' : 'Cadastrar usuário'}
        </Button>
      </div>
    </form>
  );
}

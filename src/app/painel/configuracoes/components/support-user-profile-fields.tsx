'use client';

import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { Label } from '@/design-system/typography/label';
import { USER_ROLES, type UserRole } from '@/server/session';
import type { FieldErrors } from '@/lib/form-state';
import type { SupportUserOrganizationDto } from '@/modules/hierarchy/server/support-user-management-read';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPORTE: 'SUPORTE',
  ESTOQUISTA: 'Estoquista',
  PROCESSADOR: 'PROCESSADOR',
  GESTOR: 'Gestor',
  COORDENADOR: 'Coordenador',
  INTEGRADOR: 'Integrador',
  FUNCIONARIO: 'Funcionário',
};

export function SupportUserProfileFields({
  organizations,
  fieldErrors,
  role,
  organizationId,
  onRoleChange,
  onOrganizationChange,
}: {
  readonly organizations: readonly SupportUserOrganizationDto[];
  readonly fieldErrors?: FieldErrors;
  readonly role: UserRole | '';
  readonly organizationId: string;
  readonly onRoleChange: (role: UserRole | '') => void;
  readonly onOrganizationChange: (id: string) => void;
}) {
  const availableRoles = USER_ROLES.filter((candidate) =>
    organizations.some((organization) => organization.roles.includes(candidate)),
  );
  const availableOrganizations = organizations.filter((organization) =>
    role !== '' && organization.roles.includes(role),
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="support-user-role">Perfil</Label>
          <select id="support-user-role" name="role" required value={role}
            onChange={(event) => {
              const selected = USER_ROLES.find((candidate) => candidate === event.currentTarget.value);
              onRoleChange(selected ?? '');
            }} className={INPUT_CLASS}>
            <option value="">Selecione um perfil</option>
            {availableRoles.map((candidate) => (
              <option key={candidate} value={candidate}>{ROLE_LABELS[candidate]}</option>
            ))}
          </select>
          <FieldError message={fieldErrors?.['role']?.[0]} />
        </div>
        <div>
          <Label htmlFor="support-user-organization">Organização</Label>
          <select id="support-user-organization" name="organizationId" required value={organizationId}
            disabled={!role || availableOrganizations.length === 0}
            onChange={(event) => onOrganizationChange(event.currentTarget.value)} className={INPUT_CLASS}>
            <option value="">Selecione uma organização</option>
            {availableOrganizations.map((organization) => (
              <option key={organization.id} value={organization.id}>{organization.name}</option>
            ))}
          </select>
          <FieldError message={fieldErrors?.['organizationId']?.[0]} />
          {role !== '' && availableOrganizations.length === 0 && (
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Não há organização ativa compatível com este perfil.
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="support-user-password">Senha inicial</Label>
          <input id="support-user-password" name="password" type="password" required minLength={12}
            maxLength={128} autoComplete="new-password" className={INPUT_CLASS} />
          <FieldError message={fieldErrors?.['password']?.[0]} />
        </div>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Use uma senha inicial única por usuário e compartilhe-a por um canal seguro. O CPF será
        armazenado cifrado e exibido mascarado.
      </p>
    </>
  );
}

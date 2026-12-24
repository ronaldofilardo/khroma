'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { createCoordinatorAction, createEmployeeAction } from '@/app/painel/actions';
import { MemberCreateForm } from '@/app/painel/components/team-member-create-form';
import { TeamMemberStatusButton } from '@/app/painel/components/team-member-status-button';

type TeamUser = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: string;
  readonly status?: string;
};

export function TeamSection({
  team,
  isManager,
  isIntegrator,
}: {
  readonly team: readonly TeamUser[];
  readonly isManager: boolean;
  readonly isIntegrator: boolean;
}) {
  const canToggleStatus = (role: string) =>
    (isManager && role === 'COORDENADOR') || (isIntegrator && role === 'FUNCIONARIO');

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-4">
        {isManager ? 'Coordenadores da Equipe' : 'Funcionários Técnicos'}
      </Heading>

      <div className="mb-6 flex flex-col gap-2">
        {team.length === 0 ? (
          <Text tone="muted">Nenhum membro cadastrado.</Text>
        ) : (
          team.map((user) => (
            <div key={user.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-sm">
              <div>
                <strong>{user.fullName}</strong> ({user.email}) — Papel: {user.role}
                {user.status ? ` · Status: ${user.status}` : ''}
              </div>
              {canToggleStatus(user.role) && (
                <TeamMemberStatusButton userId={user.id} currentStatus={user.status} />
              )}
            </div>
          ))
        )}
      </div>

      {isManager && (
        <MemberCreateForm
          action={createCoordinatorAction}
          heading="+ Novo Coordenador"
          submitLabel="Cadastrar Coordenador"
          idPrefix="coord"
        />
      )}

      {isIntegrator && (
        <MemberCreateForm
          action={createEmployeeAction}
          heading="+ Novo Funcionário Técnico"
          submitLabel="Cadastrar Funcionário"
          idPrefix="emp"
        />
      )}
    </div>
  );
}

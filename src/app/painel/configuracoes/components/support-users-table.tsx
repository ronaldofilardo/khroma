'use client';

import { Text } from '@/design-system/typography/text';
import type { SupportUserDto } from '@/modules/hierarchy/server/support-user-management-read';
import type { UserRole } from '@/server/session';

const ROLE_LABELS: Record<UserRole, string> = {
  SUPORTE: 'SUPORTE',
  ESTOQUISTA: 'Estoquista',
  PROCESSADOR: 'PROCESSADOR',
  GESTOR: 'Gestor',
  COORDENADOR: 'Coordenador',
  INTEGRADOR: 'Integrador',
  FUNCIONARIO: 'Funcionário',
};
const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Ativo',
  SUSPENDED: 'Suspenso',
  DEPARTED: 'Desligado',
  IN_CUSTODY: 'Em custódia',
};

export function SupportUsersTable({
  users,
  hasUsers,
}: {
  readonly users: readonly SupportUserDto[];
  readonly hasUsers: boolean;
}) {
  if (users.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-[var(--border-default)] px-4 py-10 text-center">
        <Text tone="secondary">
          {hasUsers ? 'Nenhum usuário corresponde à busca.' : 'Ainda não há usuários cadastrados.'}
        </Text>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border-default)] text-xs text-[var(--text-secondary)]">
            <th scope="col" className="px-3 py-2 font-semibold">Usuário</th>
            <th scope="col" className="px-3 py-2 font-semibold">CPF</th>
            <th scope="col" className="px-3 py-2 font-semibold">Perfil</th>
            <th scope="col" className="px-3 py-2 font-semibold">Organização</th>
            <th scope="col" className="px-3 py-2 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b border-[var(--border-subtle)] last:border-0">
              <td className="px-3 py-3">
                <span className="block font-medium text-[var(--text-primary)]">{user.fullName}</span>
                <span className="text-xs text-[var(--text-secondary)]">{user.email}</span>
              </td>
              <td className="px-3 py-3 text-[var(--text-secondary)]">{user.document || '—'}</td>
              <td className="px-3 py-3 text-[var(--text-primary)]">{ROLE_LABELS[user.role]}</td>
              <td className="px-3 py-3 text-[var(--text-secondary)]">{user.organizationName}</td>
              <td className="px-3 py-3">
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
                  {STATUS_LABELS[user.status] ?? user.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

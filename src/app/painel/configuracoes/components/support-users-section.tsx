'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { Text } from '@/design-system/typography/text';
import type { SupportUserManagementDto } from '@/modules/hierarchy/server/support-user-management-read';
import { SupportUserCreateForm } from './support-user-create-form';
import { SupportUsersTable } from './support-users-table';

export function SupportUsersSection({ data }: { readonly data: SupportUserManagementDto }) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR');
    if (!normalized) return data.users;
    return data.users.filter((user) =>
      [user.fullName, user.email, user.document, user.organizationName, user.role]
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(normalized)),
    );
  }, [data.users, query]);

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-[var(--space-5)]">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1 text-[var(--text-primary)]">
            Usuários do sistema
          </Heading>
          <Text tone="secondary">
            Consulte contas de todas as organizações. CPFs são exibidos apenas de forma mascarada.
          </Text>
        </div>
        <Button size="sm" onClick={() => setIsCreateOpen(true)}>+ Novo usuário</Button>
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Label className="sr-only" htmlFor="support-user-search">Buscar usuários</Label>
        <input id="support-user-search" type="search" value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Buscar por nome, e-mail, CPF ou organização"
          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)] sm:max-w-md" />
        <Text tone="muted">{filteredUsers.length} de {data.users.length} usuários</Text>
      </div>

      <SupportUsersTable users={filteredUsers} hasUsers={data.users.length > 0} />
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} size="2xl"
        title="Novo usuário"
        description="Cadastre a conta e vincule-a a uma organização compatível com o perfil escolhido.">
        <SupportUserCreateForm
          organizations={data.organizations}
          onSuccess={() => setIsCreateOpen(false)}
        />
      </Modal>
    </section>
  );
}

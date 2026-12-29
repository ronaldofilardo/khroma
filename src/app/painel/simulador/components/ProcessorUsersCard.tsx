'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import type { ProcessorUserDto } from '@/modules/hierarchy/server/processor-user-service';
import {
  createProcessorUserAction,
  type ProcessorUserActionState,
} from '@/modules/hierarchy/server/processor-user-action';

type Props = { readonly users: readonly ProcessorUserDto[] };

const INITIAL_STATE: ProcessorUserActionState = { ok: false, message: '' };

export function ProcessorUsersCard({ users }: Props) {
  const [state, formAction, isPending] = useActionState(createProcessorUserAction, INITIAL_STATE);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div className="mb-4">
        <Heading as="h2" variant="card" className="font-bold">
          Acessos do Perfil Processador (XEQMATE)
        </Heading>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Cadastre usuários com perfil Processador para testar o portal isolado <code>/painel/processador</code> com toggle manual de sinal.
        </p>
      </div>

      <form action={formAction} className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div>
          <Label htmlFor="proc-org" size="xs" weight="semibold" className="mb-1">Empresa Processadora</Label>
          <input id="proc-org" name="organizationName" type="text" defaultValue="XEQMATE" required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]" />
        </div>
        <div>
          <Label htmlFor="proc-name" size="xs" weight="semibold" className="mb-1">Nome Completo</Label>
          <input id="proc-name" name="fullName" type="text" required placeholder="Operador XEQMATE" className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]" />
        </div>
        <div>
          <Label htmlFor="proc-email" size="xs" weight="semibold" className="mb-1">E-mail de Acesso</Label>
          <input id="proc-email" name="email" type="email" required placeholder="operacao@xeqmate.com.br" className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]" />
        </div>
        <div>
          <Label htmlFor="proc-password" size="xs" weight="semibold" className="mb-1">Senha Inicial (mín. 12)</Label>
          <input id="proc-password" name="password" type="password" minLength={12} required className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-4">
          {state.message ? (
            <span className={`rounded px-2.5 py-1 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
              {state.message}
            </span>
          ) : <span />}
          <button type="submit" disabled={isPending} aria-busy={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
            {isPending ? 'Cadastrando…' : 'Criar Acesso Processador'}
          </button>
        </div>
      </form>

      {users.length > 0 && (
        <div className="mt-4 overflow-x-auto border-t border-[var(--color-border-subtle)] pt-3">
          <table className="w-full text-left text-xs">
            <thead className="text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-1.5 pr-3">Usuário</th>
                <th className="py-1.5 pr-3">E-mail</th>
                <th className="py-1.5 pr-3">Organização</th>
                <th className="py-1.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {users.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2 pr-3 font-medium text-[var(--color-text-primary)]">{entry.fullName}</td>
                  <td className="py-2 pr-3 font-mono text-[var(--color-text-secondary)]">{entry.email}</td>
                  <td className="py-2 pr-3 text-[var(--color-text-secondary)]">{entry.organizationName}</td>
                  <td className="py-2 font-semibold text-[var(--color-text-primary)]">{entry.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

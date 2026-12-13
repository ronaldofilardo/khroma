'use client';

import type { ComponentProps } from 'react';
import { Button } from '@/design-system/primitives/button';

export type ManagerOption = {
  readonly id: string;
  readonly name: string;
};

export type CustodyIntegrator = {
  readonly id: string;
  readonly name: string;
  readonly paymentFlow?: 'DIRETO' | 'VIA_INTEGRADOR' | null;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
  }[];
};

/** Linha da tabela de custódia: integrador, responsável, cobrança e gestor titular. */
export function CustodyAssignRow({
  integrator,
  managers,
  formAction,
  pending,
  selectedManagerId,
}: {
  readonly integrator: CustodyIntegrator;
  readonly managers: readonly ManagerOption[];
  readonly formAction: ComponentProps<'form'>['action'];
  readonly pending: boolean;
  readonly selectedManagerId: string | undefined;
}) {
  return (
    <tr>
      <td className="p-3 font-medium text-[var(--color-text-primary)]">{integrator.name}</td>
      <td className="p-3 text-[var(--color-text-secondary)]">
        {integrator.users[0]?.fullName ?? 'Sem titular'} ({integrator.users[0]?.email ?? '-'})
      </td>
      <td className="p-3">
        <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-info-text)]">
          {integrator.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
        </span>
      </td>
      <td className="p-3">
        <form action={formAction} className="flex flex-col gap-2">
          <input type="hidden" name="integratorOrganizationId" defaultValue={integrator.id} />
          <select
            name="managerOrganizationId"
            required
            aria-label={`Gestor titular de ${integrator.name}`}
            key={`mgr:${selectedManagerId ?? ''}`}
            defaultValue={selectedManagerId}
            className="w-full rounded border px-2 py-1.5 text-sm"
          >
            <option value="">Selecione o Gestor titular...</option>
            {managers.map((managerOrg) => (
              <option key={managerOrg.id} value={managerOrg.id}>
                {managerOrg.name}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Atribuindo…' : 'Atribuir ao Gestor'}
          </Button>
        </form>
      </td>
    </tr>
  );
}

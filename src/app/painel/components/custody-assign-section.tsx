'use client';

import { useActionState, type ComponentProps } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { assignIntegratorAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';

type ManagerOption = {
  readonly id: string;
  readonly name: string;
};

type CustodyIntegrator = {
  readonly id: string;
  readonly name: string;
  readonly paymentFlow?: 'DIRETO' | 'VIA_INTEGRADOR' | null;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
  }[];
};

function CustodyAssignRow({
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
      <td className="p-3 font-medium text-gray-900">{integrator.name}</td>
      <td className="p-3 text-gray-600">
        {integrator.users[0]?.fullName ?? 'Sem titular'} ({integrator.users[0]?.email ?? '-'})
      </td>
      <td className="p-3">
        <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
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

export function CustodyAssignSection({
  integrators,
  managers,
}: {
  readonly integrators: readonly CustodyIntegrator[];
  readonly managers: readonly ManagerOption[];
}) {
  // O feedback fica na seção (e não na linha): após o sucesso o `revalidatePath`
  // esvazia a lista, desmontaria a linha e apagaria a mensagem com ela.
  const [state, formAction, pending] = useActionState(
    assignIntegratorAction,
    initialFormState,
  );
  const selectedManagerId = state.values?.['managerOrganizationId'];

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
      <Heading as="h2" variant="h3" className="mb-2">
        Integradores sob Custódia Direta da Operadora ({integrators.length})
      </Heading>
      <Text variant="body-small" tone="secondary" className="mb-4">
        Empresas integradoras aguardando atribuição de um Gestor titular.
      </Text>

      <FormFeedback ok={state.ok} message={state.message} />

      {integrators.length === 0 ? (
        <div className="rounded border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
          Nenhum integrador em custódia direta no momento. Todas as empresas possuem Gestor
          vinculado.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-semibold text-gray-700 uppercase">
              <tr>
                <th className="p-3">Integrador</th>
                <th className="p-3">Responsável Técnico</th>
                <th className="p-3">Cobrança Cliente</th>
                <th className="p-3">Gestor Titular</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {integrators.map((integrator) => (
                <CustodyAssignRow
                  key={integrator.id}
                  integrator={integrator}
                  managers={managers}
                  formAction={formAction}
                  pending={pending}
                  selectedManagerId={selectedManagerId}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {integrators.length > 0 && managers.length === 0 && (
        <p className="mt-4 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Cadastre ao menos um Gestor titular para habilitar a atribuição em custódia.
        </p>
      )}
    </div>
  );
}

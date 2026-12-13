'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { assignIntegratorAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';
import {
  CustodyAssignRow,
  type CustodyIntegrator,
  type ManagerOption,
} from '@/app/painel/components/custody-assign-row';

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
        <div className="rounded border border-dashed border-[var(--border-default)] p-6 text-center text-sm text-[var(--color-text-secondary)]">
          Nenhum integrador em custódia direta no momento. Todas as empresas possuem Gestor
          vinculado.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border bg-[var(--surface-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] uppercase">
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
        <p className="mt-4 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-2 text-sm text-[var(--status-pending-text)]">
          Cadastre ao menos um Gestor titular para habilitar a atribuição em custódia.
        </p>
      )}
    </div>
  );
}

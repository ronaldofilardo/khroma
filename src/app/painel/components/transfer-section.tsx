'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { transferPortfolioAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';

type ManagerOption = {
  readonly id: string;
  readonly name: string;
  readonly integratorCount?: number;
};

const INPUT_CLASS = 'w-full rounded border px-3 py-2 text-sm';

function managerLabel(manager: ManagerOption): string {
  return manager.integratorCount !== undefined
    ? `${manager.name} (${manager.integratorCount} integradores)`
    : manager.name;
}

function TransferForm({ managers }: { readonly managers: readonly ManagerOption[] }) {
  const [state, formAction, pending] = useActionState(transferPortfolioAction, initialFormState);
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="trans-from">Gestor de Origem (em saída)</Label>
          <select
            id="trans-from"
            name="fromManagerOrgId"
            required
            key={`from:${values?.['fromManagerOrgId'] ?? ''}`}
            defaultValue={values?.['fromManagerOrgId']}
            className={INPUT_CLASS}
          >
            <option value="">Selecione o Gestor de origem...</option>
            {managers.map((managerOrg) => (
              <option key={managerOrg.id} value={managerOrg.id}>
                {managerLabel(managerOrg)}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.['fromManagerOrgId']?.[0]} />
        </div>

        <div>
          <Label htmlFor="trans-to">Gestor de Destino (que assumirá)</Label>
          <select
            id="trans-to"
            name="toManagerOrgId"
            required
            key={`to:${values?.['toManagerOrgId'] ?? ''}`}
            defaultValue={values?.['toManagerOrgId']}
            className={INPUT_CLASS}
          >
            <option value="">Selecione o Gestor de destino...</option>
            {managers.map((managerOrg) => (
              <option key={managerOrg.id} value={managerOrg.id}>
                {managerLabel(managerOrg)}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.['toManagerOrgId']?.[0]} />
        </div>
      </div>

      <div>
        <Label htmlFor="trans-reason">Motivo Obrigatório (Compliance & Auditoria)</Label>
        <input
          id="trans-reason"
          name="reason"
          required
          placeholder="Ex: Encerramento de parceria regional e migração de carteira"
          defaultValue={values?.['reason']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['reason']?.[0]} />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" variant="solid" size="md" disabled={pending}>
        {pending ? 'Transferindo…' : 'Executar Transferência de Carteira'}
      </Button>
    </form>
  );
}

export function TransferSection({ managers }: { readonly managers: readonly ManagerOption[] }) {
  if (managers.length < 2) {
    return null;
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)] md:col-span-2">
      <Heading as="h2" variant="h3" className="mb-2">
        Transferência de Carteira entre Gestores
      </Heading>
      <Text variant="body-small" tone="secondary" className="mb-4">
        Transfere atômica e irreversivelmente todos os Integradores de um Gestor em saída para outro
        Gestor, preservando contratos, IDs e histórico com registro em AuditLog. Origem e destino
        precisam ser Gestores ativos e distintos.
      </Text>

      <TransferForm managers={managers} />
    </div>
  );
}

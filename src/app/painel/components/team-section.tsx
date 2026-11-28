'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { PasswordField } from '@/design-system/primitives/password-field';
import { createCoordinatorAction, createEmployeeAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';

type TeamUser = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: string;
};

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

function MemberCreateForm({
  action,
  heading,
  submitLabel,
  idPrefix,
}: {
  readonly action: (prev: typeof initialFormState, data: FormData) => Promise<typeof initialFormState>;
  readonly heading: string;
  readonly submitLabel: string;
  readonly idPrefix: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        {heading}
      </Heading>
      <div>
        <Label htmlFor={`${idPrefix}-name`}>Nome Completo</Label>
        <input
          id={`${idPrefix}-name`}
          name="fullName"
          required
          defaultValue={values?.['fullName']}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-email`}>E-mail</Label>
        <input
          id={`${idPrefix}-email`}
          name="email"
          type="email"
          required
          defaultValue={values?.['email']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['email']?.[0]} />
      </div>
      <div>
        <Label htmlFor={`${idPrefix}-pass`}>Senha Inicial (mínimo de 8 caracteres)</Label>
        <PasswordField
          id={`${idPrefix}-pass`}
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          defaultValue={values?.['password']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['password']?.[0]} />
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Cadastrando…' : submitLabel}
      </Button>
    </form>
  );
}

export function TeamSection({
  team,
  isManager,
  isIntegrator,
}: {
  readonly team: readonly TeamUser[];
  readonly isManager: boolean;
  readonly isIntegrator: boolean;
}) {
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
            <div key={user.id} className="rounded border p-2 text-sm">
              <strong>{user.fullName}</strong> ({user.email}) — Papel: {user.role}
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

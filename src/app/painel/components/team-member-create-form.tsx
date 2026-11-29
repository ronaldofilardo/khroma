'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { PasswordField } from '@/design-system/primitives/password-field';
import { initialFormState } from '@/lib/form-state';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

/** Formulário compartilhado de criação de membro da equipe (coordenador ou funcionário). */
export function MemberCreateForm({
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

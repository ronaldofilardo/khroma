'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { createDelinquencyPolicyAction } from '@/app/painel/configuracoes/actions/policy-actions';
import { initialFormState } from '@/lib/form-state';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

export function PolicyCreateForm() {
  const [state, formAction, pending] = useActionState(
    createDelinquencyPolicyAction,
    initialFormState,
  );
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        + Nova Versão da Política de Inadimplência
      </Heading>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="pol-block">Dias até o bloqueio</Label>
          <input
            id="pol-block"
            name="blockAfterDays"
            required
            inputMode="numeric"
            placeholder="Ex: 5"
            defaultValue={values?.['blockAfterDays']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['blockAfterDays']?.[0]} />
        </div>
        <div>
          <Label htmlFor="pol-tolerance">Dias de tolerância</Label>
          <input
            id="pol-tolerance"
            name="toleranceDays"
            required
            inputMode="numeric"
            placeholder="Ex: 3"
            defaultValue={values?.['toleranceDays']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['toleranceDays']?.[0]} />
        </div>
        <div>
          <Label htmlFor="pol-validFrom">Vigência a partir de</Label>
          <input
            id="pol-validFrom"
            name="validFrom"
            type="date"
            required
            defaultValue={values?.['validFrom']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['validFrom']?.[0]} />
        </div>
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Versionando…' : 'Criar Nova Versão'}
      </Button>
    </form>
  );
}

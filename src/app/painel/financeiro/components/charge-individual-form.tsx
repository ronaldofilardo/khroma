'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateConsumerChargeAction } from '@/app/painel/financeiro/actions';
import { initialFormState } from '@/lib/form-state';
import type { AccountOptionDto } from '@/app/painel/financeiro/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ChargeGenerateForm({
  accounts,
}: {
  readonly accounts: readonly AccountOptionDto[];
}) {
  const [state, formAction, pending] = useActionState(
    generateConsumerChargeAction,
    initialFormState,
  );
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        + Gerar Cobrança do Consumidor (3 ciclos — D-33)
      </Heading>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="charge-account">Conta</Label>
          <select
            id="charge-account"
            name="consumerAccountId"
            required
            key={`acc:${values?.['consumerAccountId'] ?? ''}`}
            defaultValue={values?.['consumerAccountId']}
            className={INPUT_CLASS}
          >
            <option value="">Selecione…</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} (vence dia {account.dueDay})
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.['consumerAccountId']?.[0]} />
        </div>

        <div>
          <Label htmlFor="charge-period">Período (AAAA-MM)</Label>
          <input
            id="charge-period"
            name="period"
            type="month"
            required
            key={`period:${values?.['period'] ?? ''}`}
            defaultValue={values?.['period']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['period']?.[0]} />
        </div>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Gerando…' : 'Gerar Cobrança Individual'}
      </Button>
    </form>
  );
}

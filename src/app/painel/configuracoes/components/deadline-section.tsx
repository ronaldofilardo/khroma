'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { createDeadlineConfigAction } from '@/app/painel/configuracoes/actions/deadline-actions';
import type { DeadlineConfigDto } from '@/modules/billing/server/closing-deadline-config-read';
import { DeadlineHistoryTable } from './deadline-history-table';
import { initialFormState } from '@/lib/form-state';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

export function DeadlineSection({
  deadlines,
}: {
  readonly deadlines: readonly DeadlineConfigDto[];
}) {
  const [state, formAction, pending] = useActionState(createDeadlineConfigAction, initialFormState);
  const values = state.values;

  return (
    <section className="flex flex-col gap-4">
      <div>
        <Heading as="h3" variant="h3" className="text-base font-semibold">
          Prazos do fechamento
        </Heading>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Contestação: dias para o integrador contestar um item do fechamento. Antecedência mínima:
          dias entre a emissão do boleto e o vencimento escolhido pelo integrador. Nova vigência
          encerra a anterior.
        </p>
      </div>

      <DeadlineHistoryTable deadlines={deadlines} />

      <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="dl-contestation">Dias de contestação</Label>
            <input
              id="dl-contestation"
              name="contestationDays"
              required
              inputMode="numeric"
              placeholder="Ex: 5"
              defaultValue={values?.['contestationDays']}
              className={INPUT_CLASS}
            />
            <FieldError message={state.fieldErrors?.['contestationDays']?.[0]} />
          </div>
          <div>
            <Label htmlFor="dl-min-due">Antecedência mínima do boleto (dias)</Label>
            <input
              id="dl-min-due"
              name="minDaysBeforeDue"
              required
              inputMode="numeric"
              placeholder="Ex: 3"
              defaultValue={values?.['minDaysBeforeDue']}
              className={INPUT_CLASS}
            />
            <FieldError message={state.fieldErrors?.['minDaysBeforeDue']?.[0]} />
          </div>
          <div>
            <Label htmlFor="dl-valid-from">Início da vigência</Label>
            <input
              id="dl-valid-from"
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

        <div>
          <Button type="submit" disabled={pending}>
            {pending ? 'Salvando...' : 'Salvar nova vigência'}
          </Button>
        </div>
      </form>
    </section>
  );
}

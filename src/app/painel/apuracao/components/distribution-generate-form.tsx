'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateDistributionAction } from '@/app/painel/apuracao/actions';
import { initialFormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function GenerateForm() {
  const [state, formAction, pending] = useActionState(generateDistributionAction, initialFormState);
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-b border-[var(--color-border-subtle)] pb-5">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        + Gerar Lote de Apuração do Período
      </Heading>
      <Text tone="muted" className="text-xs">
        Base = licenças quitadas nos fechamentos do período (D-22). A taxa de R$ 2,00 fica fora da
        base e é do SUPORTE (D-24). Participações aprovadas têm de fechar 100% da base.
      </Text>

      <div className="max-w-xs">
        <Label htmlFor="distribution-period">Período (AAAA-MM)</Label>
        <input
          id="distribution-period"
          name="period"
          type="month"
          required
          key={`period:${values?.['period'] ?? ''}`}
          defaultValue={values?.['period']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['period']?.[0]} />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Apurando…' : 'Gerar Apuração'}
      </Button>
    </form>
  );
}

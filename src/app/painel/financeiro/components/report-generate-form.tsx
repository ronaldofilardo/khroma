'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateClosingReportAction } from '@/app/painel/financeiro/closing-report-actions';
import { initialFormState } from '@/lib/form-state';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

export function ReportGenerateForm() {
  const [state, formAction, pending] = useActionState(
    generateClosingReportAction,
    initialFormState,
  );
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        + Gerar Fechamento do Período (compilação automática — D-16)
      </Heading>
      <Text tone="muted" className="text-xs">
        Retrato das licenças LIGADAS com preço vigente + uma linha de taxa por boleto Asaas pago
        desde o fechamento anterior. O total sempre reproduz a soma das linhas.
      </Text>

      <div className="max-w-xs">
        <Label htmlFor="report-period">Período (AAAA-MM)</Label>
        <input
          id="report-period"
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
        {pending ? 'Gerando…' : 'Gerar Fechamento'}
      </Button>
    </form>
  );
}

'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateClosingReportAction } from '@/app/painel/financeiro/closing-report-actions';
import { initialFormState } from '@/lib/form-state';

function currentPeriodValue(): string {
  return new Date().toISOString().slice(0, 7);
}

/** Ação exclusiva do SUPORTE para gerar/atualizar os relatórios diários do período. */
export function ClosingBatchControls() {
  const [state, formAction, pending] = useActionState(generateClosingReportAction, initialFormState);
  const periodDefault = state.values?.['period'] ?? currentPeriodValue();

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Geração Diária de Fechamentos (SUPORTE)
      </Heading>
      <Text tone="secondary" className="mb-3 text-xs">
        Gera uma nova versão do fechamento mensal para todos os integradores do período (2ªs
        licenças proporcionais, recorrências cheias e taxas Asaas), substituindo versões abertas.
      </Text>

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor="batch-closing-period">Período (AAAA-MM)</Label>
          <input
            id="batch-closing-period"
            name="period"
            type="month"
            required
            defaultValue={periodDefault}
            className="rounded border px-3 py-1.5 text-sm"
          />
          <FieldError message={state.fieldErrors?.['period']?.[0]} />
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Gerando…' : 'Gerar fechamentos do período'}
        </Button>
      </form>

      <div className="mt-2">
        <FormFeedback ok={state.ok} message={state.message} />
      </div>
    </div>
  );
}

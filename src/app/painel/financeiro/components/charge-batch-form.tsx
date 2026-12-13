'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateBatchConsumerChargesAction } from '@/app/painel/financeiro/actions';
import { initialFormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function BatchChargeGenerateForm() {
  const [state, formAction, pending] = useActionState(
    generateBatchConsumerChargesAction,
    initialFormState,
  );
  const values = state.values;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
    >
      <div>
        <Heading as="h3" variant="h3" className="text-sm font-semibold flex items-center gap-1.5">
          <span className="text-[var(--status-pending-text)] font-bold">⚡</span> Faturamento em Lote (Toda a Carteira Asaas)
        </Heading>
        <Text tone="secondary" className="text-xs mt-0.5">
          Gera as cobranças mensais para todas as contas ativas com licenças ligadas que ainda não possuem fatura no período.
        </Text>
      </div>

      <div className="flex flex-wrap items-end gap-3 pt-1">
        <div className="w-48">
          <Label htmlFor="batch-period" className="text-xs">Competência (AAAA-MM)</Label>
          <input
            id="batch-period"
            name="period"
            type="month"
            required
            defaultValue={values?.['period']}
            className={INPUT_CLASS}
          />
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Faturando em lote…' : '⚡ Faturar Carteira Completa'}
        </Button>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  markDistributionLinePaidAction,
  validateDistributionLineInvoiceAction,
} from '@/app/painel/apuracao/line-actions';
import { initialFormState } from '@/lib/form-state';
import type { DistributionLineDto } from '@/app/painel/apuracao/dto';

function InvoiceValidationForm({ lineId }: { readonly lineId: string }) {
  const [state, formAction, pending] = useActionState(validateDistributionLineInvoiceAction, initialFormState);
  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="lineId" value={lineId} />
      <div className="flex items-center gap-1">
        <input
          type="text"
          name="invoiceNumber"
          required
          maxLength={80}
          placeholder="Nº NF"
          aria-label="Número da Nota Fiscal"
          className="w-24 rounded border border-[var(--color-border-strong)] px-1.5 py-0.5 text-xs"
        />
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? 'Validando…' : 'Validar NF'}
        </Button>
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

function PayLineButton({ lineId }: { readonly lineId: string }) {
  const [state, formAction, pending] = useActionState(markDistributionLinePaidAction, initialFormState);
  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="lineId" value={lineId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Pagando…' : 'Pagar linha'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function DistributionLineActions({ line }: { readonly line: DistributionLineDto }) {
  if (line.status === 'PAGO' || line.status === 'CONCILIADO') {
    const label = line.status === 'CONCILIADO' ? 'Conciliado' : 'Pago';
    const nfInfo = line.invoiceNumber ? ` · NF ${line.invoiceNumber}` : '';
    return <span className="text-[11px] text-[var(--color-text-secondary)]">{label}{nfInfo}</span>;
  }
  const needsInvoice = line.actor !== 'SUPORTE' && line.invoiceStatus !== 'NF_VALIDADA';
  if (needsInvoice) {
    return <InvoiceValidationForm lineId={line.id} />;
  }
  return (
    <div className="inline-flex flex-col items-end gap-1">
      {line.invoiceStatus === 'NF_VALIDADA' && line.invoiceNumber && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">NF {line.invoiceNumber}</span>
      )}
      {line.actor === 'SUPORTE' && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">NF dispensada</span>
      )}
      <PayLineButton lineId={line.id} />
    </div>
  );
}

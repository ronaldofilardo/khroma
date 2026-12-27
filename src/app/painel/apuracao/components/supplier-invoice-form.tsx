'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { formatMoney } from '@/lib/format';
import { initialFormState } from '@/lib/form-state';
import { validateSupplierInvoiceAction } from '@/app/painel/apuracao/supplier-actions';
import type { SupplierGroup } from '@/modules/distribution/domain/distribution-period-grouping-types';

function parseBrlInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\./g, '').replace(',', '.');
  if (cleaned.length === 0) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function SupplierInvoiceForm({
  period,
  group,
}: {
  readonly period: string;
  readonly group: SupplierGroup;
}) {
  const [checked, setChecked] = useState(group.stage === 'nf-a-validar');
  const [invoiceNumber, setInvoiceNumber] = useState(group.invoiceNumber ?? '');
  const [invoiceAmount, setInvoiceAmount] = useState(
    group.invoiceAmount !== null ? group.invoiceAmount.toFixed(2).replace('.', ',') : group.totalAmount.toFixed(2).replace('.', ','),
  );
  const [state, formAction, pending] = useActionState(validateSupplierInvoiceAction, initialFormState);

  const parsedAmount = parseBrlInput(invoiceAmount);
  const liveDiff = parsedAmount !== null ? parsedAmount - group.totalAmount : 0;
  const hasDivergence = parsedAmount !== null && Math.abs(liveDiff) >= 0.01;
  const checkboxLabel = group.actor === 'GESTOR' ? 'Concordar e validar NF do gestor' : 'NF recebida do fornecedor';

  return (
    <form action={formAction} className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 text-xs">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="actorCompanyId" value={group.actorCompanyId ?? ''} />
      <input type="hidden" name="actorOrgId" value={group.actorOrgId ?? ''} />
      <input type="hidden" name="lineIds" value={group.lines.map((line) => line.id).join(',')} />

      <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--text-primary)]">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          className="h-4 w-4 accent-[var(--accent-brand)]"
        />
        {checkboxLabel}
      </label>

      {checked ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-[var(--text-secondary)]">
            Nº da NF
            <input
              type="text"
              name="invoiceNumber"
              required
              maxLength={80}
              value={invoiceNumber}
              onChange={(event) => setInvoiceNumber(event.target.value)}
              placeholder="Ex.: 001234"
              className="w-32 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[var(--text-secondary)]">
            Valor da NF (R$)
            <input
              type="text"
              name="invoiceAmount"
              required
              value={invoiceAmount}
              onChange={(event) => setInvoiceAmount(event.target.value)}
              placeholder="0,00"
              className="w-32 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--text-primary)]"
            />
          </label>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Salvando…' : 'Confirmar NF'}
          </Button>
          {hasDivergence ? (
            <span className="rounded-[var(--radius-xs)] border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-1 font-mono text-[11px] tabular-nums text-[var(--status-pending-text)]">
              Divergência: {liveDiff > 0 ? '+' : ''}{formatMoney(liveDiff)}
            </span>
          ) : null}
        </div>
      ) : null}

      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

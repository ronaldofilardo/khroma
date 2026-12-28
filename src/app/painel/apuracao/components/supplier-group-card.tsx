'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { formatMoney } from '@/lib/format';
import { initialFormState } from '@/lib/form-state';
import { paySupplierGroupAction } from '@/app/painel/apuracao/supplier-actions';
import type { SupplierGroup } from '@/modules/distribution/domain/distribution-period-grouping-types';
import { SupplierInvoiceForm } from './supplier-invoice-form';
import { Heading } from '@/design-system/typography/heading';

const STAGE_META: Record<SupplierGroup['stage'], { readonly label: string; readonly cls: string }> = {
  'pendentes-nf': { label: 'Aguardando NF', cls: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]' },
  'nf-a-validar': { label: 'NF informada (validar)', cls: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]' },
  'prontos-pagar': { label: 'Pronto para pagar', cls: 'bg-[var(--accent-brand-subtle)] text-[var(--accent-brand-text)]' },
  pagos: { label: 'Pago', cls: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' },
};

function CopySummaryButton({ period, group }: { readonly period: string; readonly group: SupplierGroup }) {
  const [copied, setCopied] = useState(false);
  const copyText = async () => {
    const items = group.lines.map((line) => `- ${line.productCode} ${line.productName}: ${formatMoney(line.amount)}`).join('\n');
    const summary = `${group.displayName} | Ref.: ${period} | Total: ${formatMoney(group.totalAmount)}${group.invoiceNumber ? ` | NF: ${group.invoiceNumber}` : ''}\n${items}`;
    await navigator.clipboard?.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Button type="button" size="sm" variant="outline" onClick={copyText}>
      {copied ? 'Copiado' : 'Copiar resumo'}
    </Button>
  );
}

export function SupplierGroupCard({ period, group }: { readonly period: string; readonly group: SupplierGroup }) {
  const [payState, payAction, paying] = useActionState(paySupplierGroupAction, initialFormState);
  const meta = STAGE_META[group.stage];

  return (
    <article className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Heading as="h4" variant="card">{group.displayName}</Heading>
          <span className={`rounded-[var(--radius-xs)] px-2 py-0.5 text-xs font-medium ${meta.cls}`}>{meta.label}</span>
          {group.invoiceNumber ? (
            <span className="font-mono text-xs text-[var(--text-secondary)]">NF {group.invoiceNumber}</span>
          ) : null}
          {group.invoiceDifference !== null ? (
            <span className="rounded-[var(--radius-xs)] border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-1.5 py-0.5 font-mono text-xs tabular-nums text-[var(--status-pending-text)]">
              Δ {group.invoiceDifference > 0 ? '+' : ''}{formatMoney(group.invoiceDifference)}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
            {formatMoney(group.totalAmount)}
          </span>
          <CopySummaryButton period={period} group={group} />
          {group.stage === 'prontos-pagar' ? (
            <form action={payAction}>
              <input type="hidden" name="period" value={period} />
              <input type="hidden" name="lineIds" value={group.lines.map((line) => line.id).join(',')} />
              <Button type="submit" size="sm" disabled={paying}>
                {paying ? 'Pagando…' : group.actor === 'SUPORTE' ? 'Baixar residual' : 'Pagar fornecedor'}
              </Button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-left text-[var(--text-muted)]">
              <th className="py-1 pr-2 font-medium">Equipamento / Serviço</th>
              <th className="py-1 pr-2 font-medium">Detalhe</th>
              <th className="py-1 pr-2 text-right font-medium">%</th>
              <th className="py-1 text-right font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {group.lines.map((line) => (
              <tr key={line.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                <td className="py-1.5 pr-2 font-medium text-[var(--text-primary)]">{line.productCode} — {line.productName}</td>
                <td className="py-1.5 pr-2 text-[var(--text-secondary)]">{line.description}</td>
                <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-[var(--text-secondary)]">{line.sharePercent.toFixed(2)}%</td>
                <td className="py-1.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">{formatMoney(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {group.actor !== 'SUPORTE' && (group.stage === 'pendentes-nf' || group.stage === 'nf-a-validar') ? (
        <SupplierInvoiceForm period={period} group={group} />
      ) : null}

      <FormFeedback ok={payState.ok} message={payState.message} />
    </article>
  );
}

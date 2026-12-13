'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { emitClosingReportAction } from '@/app/painel/financeiro/closing-report-actions';
import { initialFormState } from '@/lib/form-state';
import type { ReportDto } from '@/app/painel/financeiro/dto';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  GERADO: 'Gerado (aguardando emissão)',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  QUITADO: 'Quitado',
  VENCIDO: 'Vencido',
  CANCELADO: 'Cancelado',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  GERADO: 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)]',
  AGUARDANDO_PAGAMENTO: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
  QUITADO: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  VENCIDO: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  CANCELADO: 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]',
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function EmitButton({ reportId }: { readonly reportId: string }) {
  const [state, formAction, pending] = useActionState(emitClosingReportAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="reportId" value={reportId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Emitindo…' : 'Emitir cobrança (10 dias)'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function ReportCard({ report, canManage }: { readonly report: ReportDto; readonly canManage: boolean }) {
  const licenseLines = report.lines.filter((line) => line.type === 'LICENSE');
  const feeLines = report.lines.filter((line) => line.type === 'FEE');
  const lineTotal = report.lines.reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Fechamento {report.period}</span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[report.status] ?? 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]'}`}>
            {STATUS_LABEL[report.status] ?? report.status}
          </span>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {licenseLines.length} licença(s) · {feeLines.length} taxa(s)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(report.total)}</span>
          {canManage && report.status === 'GERADO' && <EmitButton reportId={report.id} />}
        </div>
      </div>

      <div className="-mx-1 overflow-x-auto px-1">

      
        <table className="mt-2 w-full text-xs">
        <tbody>
          {report.lines.map((line) => (
            <tr key={line.id} className={line.type === 'FEE' ? 'text-[var(--text-secondary)]' : 'text-[var(--color-text-secondary)]'}>
              <td className="py-0.5 pr-2">
                {line.type === 'FEE' ? 'TAXA' : 'LICENÇA'} — {line.description}
              </td>
              <td className="py-0.5 text-right">
                {line.quantity > 1 && `${line.quantity} × ${formatMoney(line.unitPrice)} = `}
                {formatMoney(line.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
</div>

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
        <span>
          Soma das linhas: {formatMoney(lineTotal)}
          {Math.abs(lineTotal - report.total) < 0.005 && ' ✓ confere com o total'}
        </span>
        <span>
          Gerado em {formatDate(report.generatedAt)}
          {report.dueDate !== null && <> · limite {formatDate(report.dueDate)}</>}
          {report.paidAt !== null && <> · quitado {formatDate(report.paidAt)}</>}
          {report.asaasChargeId !== null && <> · {report.asaasChargeId}</>}
        </span>
      </div>
    </div>
  );
}

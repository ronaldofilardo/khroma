'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  emitClosingReportAction,
  generateClosingReportAction,
} from '@/app/painel/financeiro/actions';
import { initialFormState } from '@/lib/form-state';
import type { ReportDto } from '@/app/painel/financeiro/dto';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  GERADO: 'Gerado (aguardando emissão)',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  QUITADO: 'Quitado',
  VENCIDO: 'Vencido',
  CANCELADO: 'Cancelado',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  GERADO: 'bg-slate-100 text-slate-700',
  AGUARDANDO_PAGAMENTO: 'bg-blue-100 text-blue-800',
  QUITADO: 'bg-emerald-100 text-emerald-800',
  VENCIDO: 'bg-red-100 text-red-800',
  CANCELADO: 'bg-gray-200 text-gray-700',
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function ReportGenerateForm() {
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

function ReportCard({ report, canManage }: { readonly report: ReportDto; readonly canManage: boolean }) {
  const licenseLines = report.lines.filter((line) => line.type === 'LICENSE');
  const feeLines = report.lines.filter((line) => line.type === 'FEE');
  const lineTotal = report.lines.reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Fechamento {report.period}</span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[report.status] ?? 'bg-gray-200 text-gray-700'}`}>
            {STATUS_LABEL[report.status] ?? report.status}
          </span>
          <span className="text-xs text-gray-600">
            {licenseLines.length} licença(s) · {feeLines.length} taxa(s)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(report.total)}</span>
          {canManage && report.status === 'GERADO' && <EmitButton reportId={report.id} />}
        </div>
      </div>

      <table className="mt-2 w-full text-xs">
        <tbody>
          {report.lines.map((line) => (
            <tr key={line.id} className={line.type === 'FEE' ? 'text-purple-800' : 'text-gray-600'}>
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

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-gray-600">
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

export function ReportSection({
  reports,
  canManage,
}: {
  readonly reports: readonly ReportDto[];
  readonly canManage: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Fechamento Mensal para o SUPORTE
      </Heading>
      <Text tone="secondary" className="mb-4">
        Compilação do que ficou LIGADO no período, com preço 1:1 por licença e taxas de R$ 2,00
        dos boletos Asaas pagos. Sem quitação até a data limite, o acesso do período seguinte é
        bloqueado (D-21); a quitação libera na hora.
      </Text>

      <div className="mb-6 flex flex-col gap-3">
        {reports.length === 0 ? (
          <Text tone="muted">Nenhum fechamento gerado ainda.</Text>
        ) : (
          reports.map((report) => <ReportCard key={report.id} report={report} canManage={canManage} />)
        )}
      </div>

      {canManage && <ReportGenerateForm />}
    </div>
  );
}

'use client';

import type { ReportDto } from '@/app/painel/financeiro/dto';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import { ReportLinesTable } from '@/app/painel/financeiro/components/report-lines-table';
import { ReportAsaasFeeSummary } from '@/app/painel/financeiro/components/report-asaas-fee-summary';
import { ReportComplementList } from '@/app/painel/financeiro/components/report-complement-list';
import { ReportFinalizeBar } from '@/app/painel/financeiro/components/report-finalize-bar';

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  GERADO: 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)]',
  AGUARDANDO_RESOLUCAO: 'bg-[var(--status-warning-surface)] text-[var(--status-warning-text)]',
  AGUARDANDO_PAGAMENTO: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
  QUITADO: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  VENCIDO: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  CANCELADO: 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]',
  SUBSTITUIDO: 'bg-[var(--surface-inset)] text-[var(--color-text-secondary)]',
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function ReportCard({ report, canManage }: { readonly report: ReportDto; readonly canManage: boolean }) {
  const licenseLines = report.lines.filter((line) => line.type === 'LICENSE' && line.informational !== true);
  const feeLines = report.lines.filter((line) => line.type === 'FEE');
  const lineTotal = report.lines
    .filter((line) => line.informational !== true)
    .reduce((sum, line) => sum + line.amount, 0);
  const canContest = canManage && report.canContest;

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">
            Fechamento {report.period} · v{report.version}
          </span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[report.status] ?? 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]'}`}>
            {report.status === 'GERADO'
              ? report.canContest
                ? 'Em janela de contestação'
                : 'Aguardando emissão'
              : (STATUS_LABEL[report.status] ?? report.status)}
          </span>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {licenseLines.length} licença(s) · {feeLines.length} taxa(s)
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="font-semibold">
            {formatMoney(report.heldAmount > 0 ? Math.max(report.total - report.heldAmount, 0) : report.total)}
          </span>
          {report.heldAmount > 0 && (
            <span className="text-[11px] text-[var(--status-warning-text)]">
              Bruto: {formatMoney(report.total)} · Retido: {formatMoney(report.heldAmount)}
            </span>
          )}
        </div>
      </div>

      <ReportLinesTable lines={report.lines} canContest={canContest} />
      <ReportAsaasFeeSummary lines={report.lines} />
      {canContest && <ReportFinalizeBar report={report} />}

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
        <span>
          Soma das linhas faturáveis: {formatMoney(lineTotal)}
          {Math.abs(lineTotal - report.total) < 0.005 && ' ✓ confere com o total'}
        </span>
        <span>
          Gerado em {formatDate(report.generatedAt)}
          {report.cutoffDate !== null && <> · corte {formatDate(report.cutoffDate)}</>}
          {report.dueDate !== null && <> · limite {formatDate(report.dueDate)}</>}
          {report.paidAt !== null && <> · quitado {formatDate(report.paidAt)}</>}
          {report.asaasChargeId !== null && <> · {report.asaasChargeId}</>}
        </span>
      </div>

      <ReportComplementList complements={report.complementCharges} />
    </div>
  );
}

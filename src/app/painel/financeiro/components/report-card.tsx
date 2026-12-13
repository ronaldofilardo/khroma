'use client';

import type { ReportDto, ReportLineDto } from '@/app/painel/financeiro/dto';
import { LineDisputeCell } from '@/app/painel/financeiro/components/line-dispute-cell';
import { ReportComplementList } from '@/app/painel/financeiro/components/report-complement-list';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  GERADO: 'Gerado (em janela de contestação)',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  QUITADO: 'Quitado',
  VENCIDO: 'Vencido',
  CANCELADO: 'Cancelado',
  SUBSTITUIDO: 'Substituído',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  GERADO: 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)]',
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

function formatLineKind(line: ReportLineDto): string {
  if (line.type === 'FEE') return 'TAXA';
  if (line.licenseCycle === 2) return '2ª PRO-RATA';
  return 'CHEIA 3ª+';
}

export function ReportCard({ report, canManage }: { readonly report: ReportDto; readonly canManage: boolean }) {
  const licenseLines = report.lines.filter((line) => line.type === 'LICENSE');
  const feeLines = report.lines.filter((line) => line.type === 'FEE');
  const lineTotal = report.lines.reduce((sum, line) => sum + line.amount, 0);
  const canContest = canManage && report.canContest;

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">
            Fechamento {report.period} · v{report.version}
          </span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[report.status] ?? 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]'}`}>
            {STATUS_LABEL[report.status] ?? report.status}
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

      <div className="-mx-1 overflow-x-auto px-1">
        <table className="mt-2 w-full text-xs">
          <tbody>
            {report.lines.map((line) => (
              <tr key={line.id} className={line.type === 'FEE' ? 'text-[var(--text-secondary)]' : 'text-[var(--color-text-secondary)]'}>
                <td className="py-0.5 pr-2">
                  {formatLineKind(line)} — {line.description}
                </td>
                <td className="py-0.5 text-right">
                  {line.quantity > 1 && `${line.quantity} × ${formatMoney(line.unitPrice)} = `}
                  {formatMoney(line.amount)}
                </td>
                <td className="py-0.5 pl-2 text-right">
                  <LineDisputeCell line={line} canContest={canContest} />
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

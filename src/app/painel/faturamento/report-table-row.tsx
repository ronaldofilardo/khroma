import { formatDate, formatMoney, toNumber } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import { ReportRowActions } from '@/app/painel/faturamento/report-row-actions';
import {
  ReportAsaasFeeSummary,
  type AsaasFeeLineLike,
} from '@/app/painel/financeiro/components/report-asaas-fee-summary';

export type ReportDisputeSummary = {
  readonly id: string;
  readonly status: string;
  readonly chargedAt: Date | null;
  readonly complementChargeId: string | null;
};

export type FaturamentoReportLike = {
  readonly id: string;
  readonly organizationId: string;
  readonly period: string;
  readonly version?: number;
  readonly cutoffDate?: Date | null;
  readonly dueDate: Date | null;
  readonly totalAmount: { toString(): string };
  readonly heldAmount?: { toString(): string };
  readonly status: string;
  readonly lines: readonly AsaasFeeLineLike[];
  readonly disputes?: readonly ReportDisputeSummary[];
  readonly complementCharges?: readonly {
    readonly id: string;
    readonly amount: { toString(): string };
    readonly status: string;
  }[];
};

function hasConfirmedUnchargedDisputes(disputes: readonly ReportDisputeSummary[] | undefined): boolean {
  return (disputes ?? []).some(
    (dispute) =>
      dispute.status === 'CONFIRMADA' &&
      dispute.chargedAt === null &&
      dispute.complementChargeId === null,
  );
}

export function ReportTableRow({
  report,
  integratorName,
  isSuporte,
}: {
  readonly report: FaturamentoReportLike;
  readonly integratorName: string;
  readonly isSuporte: boolean;
}) {
  const total = toNumber(report.totalAmount);
  const held = report.heldAmount ? toNumber(report.heldAmount) : 0;
  const openComplements = (report.complementCharges ?? [])
    .filter((entry) => entry.status === 'AGUARDANDO_PAGAMENTO' || entry.status === 'VENCIDO')
    .map((entry) => ({ id: entry.id, amount: toNumber(entry.amount) }));

  const feeLines = report.lines.filter((line) => line.type === 'FEE');

  return (
    <tr className="border-b border-[var(--color-border-subtle)]">
      <td className="py-2 pr-3">{integratorName}</td>
      <td className="py-2 pr-3">
        {report.period} <span className="text-xs text-[var(--text-muted)]">v{report.version ?? 1}</span>
      </td>
      <td className="py-2 pr-3">{report.cutoffDate ? formatDate(report.cutoffDate) : '—'}</td>
      <td className="py-2 pr-3">
        {feeLines.length > 0 ? (
          <details>
            <summary className="cursor-pointer underline">{report.lines.length} ({feeLines.length} taxa)</summary>
            <ReportAsaasFeeSummary lines={feeLines} />
          </details>
        ) : (
          report.lines.length
        )}
      </td>
      <td className="py-2 pr-3 font-semibold">
        {formatMoney(held > 0 ? Math.max(total - held, 0) : total)}
        {held > 0 && (
          <div className="text-[11px] font-normal text-[var(--status-warning-text)]">
            bruto {formatMoney(total)} · retido {formatMoney(held)}
          </div>
        )}
      </td>
      <td className="py-2 pr-3">{STATUS_LABEL[report.status] ?? report.status}</td>
      <td className="py-2 pr-3">{report.dueDate === null ? '—' : formatDate(report.dueDate)}</td>
      {isSuporte && (
        <td className="py-2 pr-3 text-right">
          <ReportRowActions
            reportId={report.id}
            status={report.status}
            cutoffDate={report.cutoffDate ? report.cutoffDate.toISOString() : null}
            hasPendingConfirmedDisputes={hasConfirmedUnchargedDisputes(report.disputes)}
            openComplements={openComplements}
          />
        </td>
      )}
    </tr>
  );
}

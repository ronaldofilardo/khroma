import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatDate, formatMoney, toNumber } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';

type ReportLike = {
  readonly id: string;
  readonly organizationId: string;
  readonly period: string;
  readonly dueDate: Date | null;
  readonly totalAmount: { toString(): string };
  readonly status: string;
  readonly lines: readonly unknown[];
};

/** Fechamentos de todos os integradores (visão do SUPORTE). */
export function ReportsTable({
  reports,
  orgNames,
}: {
  readonly reports: readonly ReportLike[];
  readonly orgNames: Readonly<Record<string, string>>;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-3">
        Fechamentos dos Integradores
      </Heading>
      {reports.length === 0 ? (
        <Text tone="muted">Nenhum fechamento gerado.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
                  <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-[var(--text-muted)]">
              <th className="py-2 pr-3">Integrador</th>
              <th className="py-2 pr-3">Período</th>
              <th className="py-2 pr-3">Linhas</th>
              <th className="py-2 pr-3">Total</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Limite</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.id} className="border-b border-[var(--color-border-subtle)]">
                <td className="py-2 pr-3">{orgNames[report.organizationId] ?? '—'}</td>
                <td className="py-2 pr-3">{report.period}</td>
                <td className="py-2 pr-3">{report.lines.length}</td>
                <td className="py-2 pr-3 font-semibold">
                  {formatMoney(toNumber(report.totalAmount))}
                </td>
                <td className="py-2 pr-3">{STATUS_LABEL[report.status] ?? report.status}</td>
                <td className="py-2 pr-3">
                  {report.dueDate === null ? '—' : formatDate(report.dueDate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
</div>
      )}
    </div>
  );
}

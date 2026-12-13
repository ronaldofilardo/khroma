import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ReportTableRow, type FaturamentoReportLike } from '@/app/painel/faturamento/report-table-row';

/** Fechamentos dos integradores com corte, retenção e ações de emissão do SUPORTE. */
export function ReportsTable({
  reports,
  orgNames,
  scope,
}: {
  readonly reports: readonly FaturamentoReportLike[];
  readonly orgNames: Readonly<Record<string, string>>;
  readonly scope?: string;
}) {
  const isSuporte = scope === 'SUPORTE';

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
                <th className="py-2 pr-3">Corte</th>
                <th className="py-2 pr-3">Linhas</th>
                <th className="py-2 pr-3">Total</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Limite</th>
                {isSuporte && <th className="py-2 pr-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <ReportTableRow
                  key={report.id}
                  report={report}
                  integratorName={orgNames[report.organizationId] ?? '—'}
                  isSuporte={isSuporte}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

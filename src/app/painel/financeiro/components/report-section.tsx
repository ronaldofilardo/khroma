'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { ChargeDto, ReportDto } from '@/app/painel/financeiro/dto';
import { ReportCard } from './report-card';
import { ClosingDeadlineBanner } from './closing-deadline-banner';
import { IntegratorMonthlySummary } from './integrator-monthly-summary';

export function ReportSection({
  reports,
  charges,
  canManage,
}: {
  readonly reports: readonly ReportDto[];
  readonly charges: readonly ChargeDto[];
  readonly canManage: boolean;
}) {
  const activeReport =
    reports.find((report) => report.status !== 'SUBSTITUIDO' && report.status !== 'CANCELADO') ??
    reports[0] ??
    null;

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Fechamento Mensal para o SUPORTE
      </Heading>
      <Text tone="secondary" className="mb-4">
        Cobrança das 2ªs licenças proporcionais, recorrências cheias (3ª+) e taxas Asaas de
        R$ 2,00. As 1ªs licenças cheias já foram quitadas na habilitação.
      </Text>

      <div className="mb-4 flex flex-col gap-3">
        {activeReport !== null && (
          <ClosingDeadlineBanner
            cutoffDate={activeReport.cutoffDate}
            period={activeReport.period}
          />
        )}
        <IntegratorMonthlySummary charges={charges} report={activeReport} />
      </div>

      <div className="flex flex-col gap-3">
        {reports.length === 0 ? (
          <Text tone="muted">Nenhum fechamento gerado ainda pelo SUPORTE.</Text>
        ) : (
          reports.map((report) => <ReportCard key={report.id} report={report} canManage={canManage} />)
        )}
      </div>
    </div>
  );
}

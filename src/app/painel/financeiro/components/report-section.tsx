'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { ReportDto } from '@/app/painel/financeiro/dto';
import { ReportCard } from './report-card';
import { ReportGenerateForm } from './report-generate-form';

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

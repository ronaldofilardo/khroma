import Link from 'next/link';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';
import { ClosingGenerationTab } from '@/app/painel/faturamento/closing-generation-tab';
import { ClosingDisputesTab } from '@/app/painel/faturamento/closing-disputes-tab';
import type { FaturamentoReportLike } from '@/app/painel/faturamento/report-table-row';
import type { ClosingBatchPreview } from '@/modules/billing/server/closing-batch-preview-service';
import type { OpenDisputeRow } from '@/modules/billing/server/closing-dispute-read-service';

export type ClosingSubtab = 'geracao' | 'boletos' | 'contestacoes';

export function ClosingHubSection({
  subtab,
  period,
  integrators,
  preview,
  reports,
  orgNames,
  disputes,
}: {
  readonly subtab: ClosingSubtab;
  readonly period: string;
  readonly integrators: readonly { readonly id: string; readonly name: string }[];
  readonly preview: ClosingBatchPreview;
  readonly reports: readonly FaturamentoReportLike[];
  readonly orgNames: Readonly<Record<string, string>>;
  readonly disputes: readonly OpenDisputeRow[];
}) {
  const readyCount = reports.filter((rep) => rep.status === 'GERADO').length;
  const subtabs: readonly { readonly key: ClosingSubtab; readonly label: string }[] = [
    { key: 'geracao', label: `Geração & Listagens (${preview.eligible.length})` },
    { key: 'boletos', label: `Boletos & Quitação (${readyCount})` },
    { key: 'contestacoes', label: `Contestações & Ações (${disputes.length})` },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Etapas do Fechamento">
        {subtabs.map((tab) => {
          const active = subtab === tab.key;
          return (
            <Link
              key={tab.key}
              href={`/painel/faturamento?tab=fechamento&subtab=${tab.key}&period=${encodeURIComponent(period)}`}
              className={
                active
                  ? 'rounded border border-[var(--accent-brand)] bg-[var(--accent-brand)] px-3 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)]'
                  : 'rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]'
              }
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {subtab === 'geracao' && (
        <ClosingGenerationTab period={period} integrators={integrators} preview={preview} reports={reports} orgNames={orgNames} />
      )}
      {subtab === 'boletos' && <ReportsTable reports={reports} orgNames={orgNames} scope="SUPORTE" />}
      {subtab === 'contestacoes' && <ClosingDisputesTab disputes={disputes} />}
    </div>
  );
}

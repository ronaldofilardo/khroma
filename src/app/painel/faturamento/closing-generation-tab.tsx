'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { generateClosingReportAction } from '@/app/painel/financeiro/closing-report-actions';
import { initialFormState } from '@/lib/form-state';
import { buildClosingReportsCsv, type ClosingCsvRowInput } from '@/modules/billing/domain/closing-csv-rules';
import { ClosingBatchPreviewList } from './closing-batch-preview-list';
import type { ClosingBatchPreview } from '@/modules/billing/server/closing-batch-preview-service';

function downloadCsv(reports: readonly ClosingCsvRowInput[], orgNames: Readonly<Record<string, string>>, period: string) {
  const csv = buildClosingReportsCsv(reports, orgNames);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `fechamentos-${period}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ClosingGenerationTab({
  period,
  integrators,
  preview,
  reports,
  orgNames,
}: {
  readonly period: string;
  readonly integrators: readonly { readonly id: string; readonly name: string }[];
  readonly preview: ClosingBatchPreview;
  readonly reports: readonly ClosingCsvRowInput[];
  readonly orgNames: Readonly<Record<string, string>>;
}) {
  const [state, formAction, pending] = useActionState(generateClosingReportAction, initialFormState);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
        <Heading as="h3" variant="h3" className="mb-1">Geração de Fechamentos Diários (Rotina por Acerto)</Heading>
        <Text tone="secondary" className="mb-3 text-xs">
          Gera fechamento mensal (2ªs pro-ratas, 3ªs+ cheias e taxas Asaas). Integradores sem dia de acerto ficam bloqueados.
        </Text>
        <form action={formAction} className="flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label htmlFor="gen-period" className="block font-medium">Período</label>
            <input id="gen-period" name="period" type="month" required defaultValue={period} className="mt-1 rounded border px-2 py-1.5" />
          </div>
          <div>
            <label htmlFor="gen-day" className="block font-medium">Dia de acerto (opcional)</label>
            <input id="gen-day" name="settlementDay" type="number" min={1} max={31} placeholder="Todos" className="mt-1 w-24 rounded border px-2 py-1.5" />
          </div>
          <div>
            <label htmlFor="gen-org" className="block font-medium">Integrador (opcional)</label>
            <select id="gen-org" name="integratorOrganizationId" defaultValue="" className="mt-1 rounded border px-2 py-1.5">
              <option value="">Todos elegíveis</option>
              {integrators.map((org) => (
                <option key={org.id} value={org.id}>{org.name}</option>
              ))}
            </select>
          </div>
          <Button type="submit" size="sm" disabled={pending}>{pending ? 'Gerando…' : 'Gerar Fechamentos'}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => downloadCsv(reports, orgNames, period)}>
            Exportar CSV
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => window.print()}>
            Imprimir
          </Button>
        </form>
        <div className="mt-2"><FormFeedback ok={state.ok} message={state.message} /></div>
      </div>

      <ClosingBatchPreviewList preview={preview} />
    </div>
  );
}

'use client';

import { formatMoney } from '@/lib/format';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';
import { RunActions } from './distribution-run-actions';
import { DistributionLineActions } from './distribution-line-actions';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  PREVISTO: 'Previsto',
  PAGO: 'Pago',
  CONCILIADO: 'Conciliado',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  PREVISTO: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  PAGO: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
  CONCILIADO: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
};

const ACTOR_LABEL: Readonly<Record<string, string>> = {
  SUPORTE: 'SUPORTE',
  FORNECEDOR: 'Fornecedor',
  GESTOR: 'Gestor',
};

function formatDate(iso: string | null): string {
  if (iso === null) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function RunCard({ run }: { readonly run: DistributionRunDto }) {
  const lineTotal = run.lines.reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">
            {run.productCode} — {run.productName}
          </span>
          <span className="text-xs text-[var(--color-text-secondary)]">{run.period}</span>
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[run.status] ?? 'bg-[var(--surface-inset)] text-[var(--color-text-primary)]'}`}
          >
            {STATUS_LABEL[run.status] ?? run.status}
          </span>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {run.licenseCount} licença(s) · {run.reportCount} fechamento(s) · taxa{' '}
            {formatMoney(run.feeExcludedAmount)} fora da base
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(run.baseAmount)}</span>
          <RunActions run={run} />
        </div>
      </div>

      <div className="-mx-1 overflow-x-auto px-1">

      
        <table className="mt-2 w-full text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border-subtle)] text-left text-[var(--color-text-secondary)]">
            <th className="py-1 pr-2 font-medium">Ator</th>
            <th className="py-1 pr-2 font-medium">Parcela da base</th>
            <th className="py-1 pr-2 text-right font-medium">%</th>
            <th className="py-1 pr-2 text-right font-medium">Valor</th>
            <th className="py-1 text-right font-medium">NF / Repasse</th>
          </tr>
        </thead>
        <tbody>
          {run.lines.map((line) => (
            <tr key={line.id} className="border-b border-[var(--color-border-subtle)]">
              <td className="py-1 pr-2">
                <span className="font-medium">{ACTOR_LABEL[line.actor] ?? line.actor}</span>
              </td>
              <td className="py-1 pr-2 text-[var(--color-text-secondary)]">{line.description}</td>
              <td className="py-1 pr-2 text-right">{line.sharePercent.toFixed(2)}%</td>
              <td className="py-1 pr-2 text-right font-semibold">{formatMoney(line.amount)}</td>
              <td className="py-1 text-right">
                <DistributionLineActions line={line} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
</div>

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
        <span>
          Soma das linhas: {formatMoney(lineTotal)}
          {Math.abs(lineTotal - run.baseAmount) < 0.005 && ' ✓ confere com a base apurada'}
        </span>
        <span>
          Gerado em {formatDate(run.generatedAt)}
          {run.paidAt !== null && <> · pago {formatDate(run.paidAt)}</>}
          {run.reconciledAt !== null && <> · conciliado {formatDate(run.reconciledAt)}</>}
        </span>
      </div>
    </div>
  );
}

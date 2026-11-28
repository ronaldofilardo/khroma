'use client';

import { formatMoney } from '@/lib/format';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';
import { RunActions } from './distribution-run-actions';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  PREVISTO: 'Previsto',
  PAGO: 'Pago',
  CONCILIADO: 'Conciliado',
};

const STATUS_BADGE_CLASS: Readonly<Record<string, string>> = {
  PREVISTO: 'bg-amber-100 text-amber-800',
  PAGO: 'bg-blue-100 text-blue-800',
  CONCILIADO: 'bg-emerald-100 text-emerald-800',
};

const ACTOR_LABEL: Readonly<Record<string, string>> = {
  SUPORTE: 'SUPORTE',
  SPE: 'SPE',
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
          <span className="text-xs text-gray-600">{run.period}</span>
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[run.status] ?? 'bg-gray-200 text-gray-700'}`}
          >
            {STATUS_LABEL[run.status] ?? run.status}
          </span>
          <span className="text-xs text-gray-600">
            {run.licenseCount} licença(s) · {run.reportCount} fechamento(s) · taxa{' '}
            {formatMoney(run.feeExcludedAmount)} fora da base
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold">{formatMoney(run.baseAmount)}</span>
          <RunActions run={run} />
        </div>
      </div>

      <table className="mt-2 w-full text-xs">
        <thead>
          <tr className="border-b border-[var(--color-border-subtle)] text-left text-gray-500">
            <th className="py-1 pr-2 font-medium">Ator</th>
            <th className="py-1 pr-2 font-medium">Parcela da base</th>
            <th className="py-1 pr-2 text-right font-medium">%</th>
            <th className="py-1 text-right font-medium">Valor</th>
          </tr>
        </thead>
        <tbody>
          {run.lines.map((line) => (
            <tr key={line.id} className="border-b border-[var(--color-border-subtle)]">
              <td className="py-1 pr-2">
                <span className="font-medium">{ACTOR_LABEL[line.actor] ?? line.actor}</span>
              </td>
              <td className="py-1 pr-2 text-gray-600">{line.description}</td>
              <td className="py-1 pr-2 text-right">{line.sharePercent.toFixed(2)}%</td>
              <td className="py-1 text-right font-semibold">{formatMoney(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-gray-600">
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

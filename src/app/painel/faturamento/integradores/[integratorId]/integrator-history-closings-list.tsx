import { Text } from '@/design-system/typography/text';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { STATUS_LABEL } from '@/app/painel/faturamento/status-label';
import type { HistoryClosingRow } from '@/modules/billing/server/integrator-history-types';

function fmtIsoDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function IntegratorHistoryClosingsList({ rows }: { readonly rows: readonly HistoryClosingRow[] }) {
  if (rows.length === 0) return <Text tone="muted">Nenhum fechamento gerado para este integrador.</Text>;

  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border-subtle)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b bg-[var(--surface-subtle)] uppercase text-[var(--text-muted)]">
          <tr>
            <th className="p-2.5">Período</th>
            <th className="p-2.5">Status</th>
            <th className="p-2.5">Bruto</th>
            <th className="p-2.5">Retido</th>
            <th className="p-2.5">Corte</th>
            <th className="p-2.5">Vencimento</th>
            <th className="p-2.5">Linhas / Disputas</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {rows.map((rep) => (
            <tr key={rep.id}>
              <td className="p-2.5 font-semibold">{rep.period} v{rep.version}</td>
              <td className="p-2.5">{STATUS_LABEL[rep.status] ?? rep.status}</td>
              <td className="p-2.5">{formatMoney(rep.totalAmount)}</td>
              <td className="p-2.5">{formatMoney(rep.heldAmount)}</td>
              <td className="p-2.5">{rep.cutoffDate ? fmtIsoDate(rep.cutoffDate) : '—'}</td>
              <td className="p-2.5">{rep.dueDate ? fmtIsoDate(rep.dueDate) : '—'}</td>
              <td className="p-2.5">
                {rep.linesCount} linha(s) · {rep.openDisputesCount} aberta(s) · {rep.complementsCount} comp.
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

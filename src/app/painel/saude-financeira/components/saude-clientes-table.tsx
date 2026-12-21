import Link from 'next/link';
import { EmptyState } from '@/design-system/feedback/empty-state';
import type { GestorConsumerAttentionDto } from '@/modules/billing/server/gestor-health-read-service';

function formatInstallment(current: number | null, total: number | null): string {
  if (current === null || total === null) return '—';
  return `${current}/${total}`;
}

function formatBucket(bucket: GestorConsumerAttentionDto['overdueBucket']): string {
  if (bucket === 'ATRASO_60_MAIS') return '> 60 dias';
  if (bucket === 'ATRASO_31_60') return '31–60 dias';
  if (bucket === 'ATRASO_1_30') return '1–30 dias';
  return 'Em dia';
}

export function SaudeClientesTable({
  consumers,
}: {
  readonly consumers: readonly GestorConsumerAttentionDto[];
}) {
  if (consumers.length === 0) {
    return (
      <EmptyState
        title="Nenhum cliente em atraso"
        description="Não há clientes com parcelas vencidas para o filtro selecionado."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-medium text-[var(--text-muted)]">
          <tr>
            <th className="p-3">Cliente</th>
            <th className="p-3">Integrador</th>
            <th className="p-3">Parcela</th>
            <th className="p-3">Competência</th>
            <th className="p-3">Status</th>
            <th className="p-3">Atraso</th>
            <th className="p-3">Origem</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {consumers.map((row) => (
            <tr key={`${row.consumerId}-${row.period ?? 'na'}`} className="hover:bg-[var(--surface-subtle)]">
              <td className="p-3">
                <Link
                  href={`/painel/gestores/integrador/${row.integratorId}/clientes/${row.consumerId}`}
                  className="font-semibold text-[var(--accent-brand-text)] hover:underline"
                >
                  {row.consumerName}
                </Link>
              </td>
              <td className="p-3 text-[var(--text-secondary)]">{row.integratorName}</td>
              <td className="p-3 tabular-nums">{formatInstallment(row.installmentNumber, row.totalInstallments)}</td>
              <td className="p-3 tabular-nums">{row.period ?? '—'}</td>
              <td className="p-3">{row.status}</td>
              <td className="p-3 font-semibold text-[var(--status-danger-text)]">
                {row.daysOverdue}d ({formatBucket(row.overdueBucket)})
              </td>
              <td className="p-3 text-[var(--text-secondary)]">{row.paymentOrigin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

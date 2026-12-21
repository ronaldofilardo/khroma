import { EmptyState } from '@/design-system/feedback/empty-state';
import type { GestorConsumerInstallmentDto } from '@/modules/billing/server/gestor-consumer-sheet-read';

function formatInstallment(current: number | null, total: number | null): string {
  if (current === null || total === null) return '—';
  return `${current}/${total}`;
}

function formatDatePtBr(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function ConsumerInstallmentsTable({
  installments,
}: {
  readonly installments: readonly GestorConsumerInstallmentDto[];
}) {
  if (installments.length === 0) {
    return (
      <EmptyState
        title="Nenhuma parcela encontrada"
        description="Este cliente ainda não possui parcelas registradas."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-medium text-[var(--text-muted)]">
          <tr>
            <th className="p-3">Identificação</th>
            <th className="p-3">Parcela</th>
            <th className="p-3">Competência</th>
            <th className="p-3">Vencimento</th>
            <th className="p-3">Status</th>
            <th className="p-3">Atraso</th>
            <th className="p-3">Pagamento</th>
            <th className="p-3">Origem</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {installments.map((row) => (
            <tr key={row.id} className="hover:bg-[var(--surface-subtle)]">
              <td className="p-3 text-[var(--text-primary)]">{row.installmentLabel ?? '—'}</td>
              <td className="p-3 tabular-nums">{formatInstallment(row.installmentNumber, row.totalInstallments)}</td>
              <td className="p-3 tabular-nums">{row.period}</td>
              <td className="p-3 tabular-nums">{formatDatePtBr(row.dueDate)}</td>
              <td className="p-3">{row.status}</td>
              <td className="p-3 tabular-nums">
                {row.daysOverdue > 0 ? (
                  <span className="font-semibold text-[var(--status-danger-text)]">{row.daysOverdue}d</span>
                ) : (
                  '—'
                )}
              </td>
              <td className="p-3 tabular-nums">{formatDatePtBr(row.paidAt)}</td>
              <td className="p-3 text-[var(--text-secondary)]">{row.paymentOrigin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

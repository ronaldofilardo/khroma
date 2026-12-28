import type { ExecutiveWithdrawalRow } from '@/modules/billing/server/executive-dashboard-types';
import { formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

function formatDatePtBr(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function ComodatoWithdrawalsPanel({
  rows,
}: {
  readonly rows: readonly ExecutiveWithdrawalRow[];
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">Retiradas em janela de 30 dias</Heading>
        <p className="text-xs text-[var(--text-muted)]">Equipamentos retirados aguardando devolução, reinstalação ou multa.</p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] px-3 py-6 text-center text-sm text-[var(--text-muted)]">
          Nenhuma retirada pendente de destino no momento.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                <th className="py-2 pr-3">Prazo</th>
                <th className="py-2 pr-3 text-right">Parcelas rest.</th>
                <th className="py-2 pr-3 text-right">Valor parcela</th>
                <th className="py-2 text-right">Multa prevista</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                  <td className="py-2 pr-3 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {formatDatePtBr(row.returnDeadlineAt)}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                    {row.remainingInstallments}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {formatCurrencyBrl(row.installmentAmount)}
                  </td>
                  <td className="py-2 text-right font-mono text-xs tabular-nums text-[var(--status-pending-text)]">
                    {formatCurrencyBrl(row.penaltyAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

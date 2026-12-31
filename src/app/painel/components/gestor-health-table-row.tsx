import Link from 'next/link';
import type { GestorIntegratorHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import {
  AsaasConnectionBadge,
  ClosingHealthBadge,
  SemaphoreBadge,
} from './gestor-health-semaphore-badge';

export function GestorHealthTableRow({ row }: { readonly row: GestorIntegratorHealthDto }) {
  const adherenceText =
    row.adherence.totalCount === 0
      ? 'Sem parcelas'
      : `${row.adherence.paidCount} de ${row.adherence.totalCount} pagas`;

  return (
    <tr className="hover:bg-[var(--surface-subtle)]">
      <td className="p-3">
        <SemaphoreBadge semaphore={row.semaphore} />
      </td>
      <td className="p-3">
        <Link
          href={`/painel/gestores/integrador/${row.integratorId}`}
          className="font-semibold text-[var(--accent-brand-text)] hover:underline"
        >
          {row.integratorName}
        </Link>
        {row.hasActiveAccessBlock && (
          <span
            title={row.activeAccessBlockReason ?? undefined}
            className="ml-2 inline-flex rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--status-danger-text)]"
          >
            Bloqueado
          </span>
        )}
        {row.isSyncStale && (
          <div className="mt-0.5 text-xs font-medium text-[var(--status-pending-text)]">
            Revisão pendente &gt; 7 dias
          </div>
        )}
      </td>
      <td className="p-3 tabular-nums text-[var(--text-primary)]">{row.consumersCount}</td>
      <td className="p-3">
        <AsaasConnectionBadge state={row.connectionState} />
      </td>
      <td className="p-3 tabular-nums text-[var(--text-secondary)]">{adherenceText}</td>
      <td className="p-3 tabular-nums">
        <span className={row.overdueTotalCount > 0 ? 'font-semibold text-[var(--status-danger-text)]' : 'text-[var(--text-secondary)]'}>
          {row.overdueTotalCount}
        </span>
      </td>
      <td className="p-3">
        <ClosingHealthBadge status={row.closingStatus} />
      </td>
      <td className="p-3 tabular-nums text-[var(--text-secondary)]">{row.openDisputesCount}</td>
    </tr>
  );
}

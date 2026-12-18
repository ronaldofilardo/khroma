import { Text } from '@/design-system/typography/text';
import { formatAuditAction, formatAuditEntityType } from '@/app/painel/auditoria/audit-labels';
import type { HistoryAuditRow } from '@/modules/billing/server/integrator-history-types';

export function IntegratorHistoryAuditList({ rows }: { readonly rows: readonly HistoryAuditRow[] }) {
  if (rows.length === 0) return <Text tone="muted">Nenhum evento de auditoria registrado.</Text>;

  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border-subtle)]">
      <table className="w-full text-left text-xs">
        <thead className="border-b bg-[var(--surface-subtle)] uppercase text-[var(--text-muted)]">
          <tr>
            <th className="p-2.5">Data / Hora (UTC)</th>
            <th className="p-2.5">Ação</th>
            <th className="p-2.5">Entidade</th>
            <th className="p-2.5">Detalhes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="p-2.5 whitespace-nowrap font-mono">{row.createdAt.replace('T', ' ').slice(0, 19)}</td>
              <td className="p-2.5 font-semibold">{formatAuditAction(row.action)}</td>
              <td className="p-2.5">{formatAuditEntityType(row.entityType)}</td>
              <td className="p-2.5 max-w-md truncate font-mono text-[var(--text-secondary)]">
                {row.after ? JSON.stringify(row.after) : row.before ? JSON.stringify(row.before) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listAuditLogs } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatAuditAction, formatAuditEntityType } from '@/app/painel/auditoria/audit-labels';

export const metadata = { title: 'Trilha de Auditoria — KHROMA CRM' };

export default async function AuditoriaPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const logs = await listAuditLogs(session);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Trilha de Auditoria Global (AuditLog)
        </Heading>
        <Text tone="secondary" className="mt-1">
          Histórico imutável (append-only) de operações críticas para governança, segurança e conformidade LGPD.
        </Text>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
        <div className="mb-4 flex items-center justify-between">
          <Heading as="h2" variant="h3">
            Últimos Eventos Registrados ({logs.length})
          </Heading>
          <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
            Append-Only Imutável
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="rounded border border-dashed p-6 text-center text-sm text-[var(--color-text-secondary)]">
            Nenhum evento registrado na trilha de auditoria até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto rounded border bg-[var(--surface-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] uppercase">
                <tr>
                  <th className="p-3">Data / Hora (UTC)</th>
                  <th className="p-3">Ação</th>
                  <th className="p-3">Entidade</th>
                  <th className="p-3">Correlation ID</th>
                  <th className="p-3">Detalhes / Dados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-strong)]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--surface-subtle)]">
                    <td className="p-3 whitespace-nowrap text-xs text-[var(--color-text-secondary)] font-mono">
                      {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="p-3">
                      <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-xs font-bold text-[var(--status-info-text)]">
                        {formatAuditAction(log.action)}
                      </span>
                    </td>
                    <td className="p-3 text-xs font-semibold text-[var(--color-text-primary)]">
                      {formatAuditEntityType(log.entityType)}
                    </td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)] font-mono">
                      {log.correlationId.slice(0, 8)}...
                    </td>
                    <td className="p-3 text-xs text-[var(--color-text-secondary)] max-w-xs truncate font-mono">
                      {log.before ? (
                        <>
                          <span className="text-[var(--color-text-muted)]">antes: </span>
                          {JSON.stringify(log.before)}
                          <span className="text-[var(--color-text-muted)]"> → depois: </span>
                          {log.after ? JSON.stringify(log.after) : '-'}
                        </>
                      ) : (
                        log.after ? JSON.stringify(log.after) : '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

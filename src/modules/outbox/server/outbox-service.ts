import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

/**
 * Consulta os eventos de outbox registrados (exclusivo para monitoramento do SUPORTE).
 * Inclui sinais emitidos para o conector lógico XEQMATE e sistemas satélites pendentes (§6.12).
 */
export async function listOutboxEvents(session: Session) {
  assertAuthorized(session, 'outbox:read');

  return executeTenantTransaction(session, 'outbox:read', async (tx) => {
    return tx.outboxEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

export async function listXeqmateOutboxSignals(session: Session) {
  assertAuthorized(session, 'outbox:read');

  return executeTenantTransaction(session, 'outbox:read', async (tx) => {
    return tx.outboxEvent.findMany({
      where: { targetSystem: 'XEQMATE' },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  });
}

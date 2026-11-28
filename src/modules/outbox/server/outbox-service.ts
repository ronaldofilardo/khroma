import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';


/**
 * Consulta os eventos de outbox registrados (exclusivo para monitoramento do SUPORTE).
 * Integrações externas (Omni, Martes, MKT, Lux) estão registradas como pendência de definição.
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

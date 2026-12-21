import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { syncSuporteDeadlinesInTx } from './deadline-sync-suporte';
import { syncGestorDeadlinesInTx } from './deadline-sync-gestor';
import { syncIntegratorDeadlinesInTx } from './deadline-sync-integrator';
import { syncFuncionarioDeadlinesInTx } from './deadline-sync-funcionario';

/** Sincronização sob demanda acionada exclusivamente pelo botão "Atualizar" (zero cron). */
export async function syncDeadlineNotifications(
  session: Session,
  now: Date = new Date(),
): Promise<{ readonly syncedCount: number }> {
  const syncedCount = await executeTenantTransaction(session, 'notification:manage', async (tx) => {
    if (session.role === 'SUPORTE') return syncSuporteDeadlinesInTx(tx, now);
    if (session.role === 'GESTOR') return syncGestorDeadlinesInTx(tx, session.organizationId, now);
    if (session.role === 'INTEGRADOR') return syncIntegratorDeadlinesInTx(tx, session.organizationId, now);
    if (session.role === 'FUNCIONARIO') return syncFuncionarioDeadlinesInTx(tx, session.organizationId, now);
    return 0;
  });

  return { syncedCount };
}

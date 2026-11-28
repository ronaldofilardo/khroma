import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { ensureAccessState } from '@/modules/billing/server/access-state';

/**
 * Painel do Integrador (Sprint E): contas, cobranças, relatórios e blocos.
 * A leitura avalia o estado de acesso antes de devolver os dados.
 */

// ---------------------------------------------------------------------------
// Painel do Integrador (leitura)
// ---------------------------------------------------------------------------

export async function listBillingPanel(session: Session) {
  assertAuthorized(session, 'billing:read');
  assertIntegratorScope(session);

  await ensureAccessState(session.organizationId);

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const [accounts, charges, reports, openBlocks] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, dueDay: true },
      }),
      tx.charge.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          items: { orderBy: { type: 'asc' } },
          consumerAccount: { select: { id: true, name: true, dueDay: true } },
        },
      }),
      tx.closingReport.findMany({
        where: { organizationId: session.organizationId },
        orderBy: { generatedAt: 'desc' },
        include: { lines: { orderBy: [{ type: 'asc' }, { createdAt: 'asc' }] } },
      }),
      tx.accessBlock.findMany({
        where: { organizationId: session.organizationId, endedAt: null },
        orderBy: { startedAt: 'desc' },
      }),
    ]);

    return { accounts, charges, reports, openBlocks };
  });
}

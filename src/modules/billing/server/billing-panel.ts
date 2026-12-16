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

export type BillingPanelOptions = {
  readonly chargeLimit?: number;
  readonly reportLimit?: number;
};

export async function listBillingPanel(session: Session, options?: BillingPanelOptions) {
  assertAuthorized(session, 'billing:read');
  assertIntegratorScope(session);

  await ensureAccessState(session.organizationId);

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const [accounts, charges, reports, openBlocks] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, dueDay: true },
        take: 500,
      }),
      tx.charge.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          items: { orderBy: { type: 'asc' } },
          consumerAccount: { select: { id: true, name: true, dueDay: true } },
        },
        take: options?.chargeLimit ?? 200,
      }),
      tx.closingReport.findMany({
        where: { organizationId: session.organizationId },
        orderBy: { generatedAt: 'desc' },
        include: {
          lines: {
            orderBy: [{ type: 'asc' }, { createdAt: 'asc' }],
            include: {
              disputes: {
                orderBy: { openedAt: 'desc' },
                take: 1,
                select: { id: true, status: true, reason: true, resolutionNote: true, openedAt: true },
              },
            },
          },
          complementCharges: {
            orderBy: { createdAt: 'desc' },
            select: { id: true, amount: true, dueDate: true, status: true, paidAt: true },
          },
        },
        take: options?.reportLimit ?? 36,
      }),
      tx.accessBlock.findMany({
        where: { organizationId: session.organizationId, endedAt: null },
        orderBy: { startedAt: 'desc' },
        take: 100,
      }),
    ]);

    return { accounts, charges, reports, openBlocks };
  });
}

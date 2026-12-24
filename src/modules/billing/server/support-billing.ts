import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

/**
 * Visão consolidada do SUPORTE sobre faturamento (leitura global).
 */

// ---------------------------------------------------------------------------
// Visão do SUPORTE (faturamento)
// ---------------------------------------------------------------------------

export async function listSupportBilling(session: Session) {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const [reports, charges, feeEntries, organizations] = await Promise.all([
      tx.closingReport.findMany({
        orderBy: { generatedAt: 'desc' },
        take: 200,
        include: { lines: { orderBy: [{ type: 'asc' }, { createdAt: 'asc' }] } },
      }),
      tx.charge.findMany({
        where: { deletedAt: null, channel: { not: 'INTEGRADOR_ASAAS' } },
        orderBy: { createdAt: 'desc' },
        take: 300,
        include: {
          items: { orderBy: { type: 'asc' } },
          consumerAccount: { select: { name: true } },
        },
      }),
      tx.operationalFeeEntry.findMany({ orderBy: { createdAt: 'desc' }, take: 300 }),
      tx.organization.findMany({ select: { id: true, name: true } }),
    ]);

    const orgNames = new Map(organizations.map((org) => [org.id, org.name]));
    return { reports, charges, feeEntries, orgNames: Object.fromEntries(orgNames) };
  });
}


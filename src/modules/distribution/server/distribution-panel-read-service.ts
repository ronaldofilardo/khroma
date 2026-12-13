import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { assertSupportScope } from './distribution-scope-guard';
import { toNumber } from './distribution-apuration-types';

/** Visão do SUPORTE: lotes, linhas e fechamentos do período para conciliar. */
export async function listDistributionPanel(session: Session) {
  assertAuthorized(session, 'distribution:read');
  assertSupportScope(session);

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const [runs, reports, organizations] = await Promise.all([
      tx.distributionRun.findMany({
        orderBy: [{ period: 'desc' }, { generatedAt: 'desc' }],
        include: { lines: { orderBy: [{ actor: 'asc' }, { amount: 'desc' }] } },
      }),
      tx.closingReport.findMany({
        orderBy: [{ period: 'desc' }, { generatedAt: 'desc' }],
        select: {
          id: true,
          organizationId: true,
          managerId: true,
          period: true,
          version: true,
          cutoffDate: true,
          dueDate: true,
          totalAmount: true,
          heldAmount: true,
          status: true,
          generatedAt: true,
          paidAt: true,
          lines: { orderBy: [{ type: 'asc' }, { createdAt: 'asc' }] },
          disputes: {
            select: { id: true, status: true, chargedAt: true, complementChargeId: true },
          },
          complementCharges: {
            orderBy: { createdAt: 'desc' },
            select: { id: true, amount: true, dueDate: true, status: true, paidAt: true },
          },
        },
      }),
      tx.organization.findMany({ select: { id: true, name: true } }),
    ]);

    const orgNames = Object.fromEntries(organizations.map((org) => [org.id, org.name]));
    return { runs, reports, orgNames };
  });
}

/** Extrato do GESTOR: apenas as linhas da sua carteira (RLS + escopo). */
export async function listManagerStatement(session: Session) {
  assertAuthorized(session, 'distribution:read');
  if (session.scope !== 'GESTOR') {
    throw new ForbiddenError('Acesso exclusivo do Gestor.');
  }

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const lines = await tx.distributionLine.findMany({
      where: { actorOrgId: session.organizationId },
      include: {
        run: {
          select: {
            id: true,
            period: true,
            productCode: true,
            productName: true,
            status: true,
            generatedAt: true,
            paidAt: true,
            reconciledAt: true,
          },
        },
      },
      orderBy: [{ run: { generatedAt: 'desc' } }, { amount: 'desc' }],
    });

    const totals = { PREVISTO: 0, PAGO: 0, CONCILIADO: 0 };
    for (const line of lines) {
      totals[line.status] = Math.round((totals[line.status] + toNumber(line.amount)) * 100) / 100;
    }

    return { lines, totals, total: Math.round((totals.PREVISTO + totals.PAGO + totals.CONCILIADO) * 100) / 100 };
  });
}

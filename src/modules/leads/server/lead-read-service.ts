import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

/**
 * Lista leads com filtro de escopo estrito:
 * - SUPORTE vê todos os leads.
 * - Parceiros (GESTOR / INTEGRADOR) veem apenas leads atribuídos à sua organização.
 */
export async function listLeads(session: Session) {
  assertAuthorized(session, 'lead:read');

  return executeTenantTransaction(session, 'lead:read', async (tx) => {
    if (session.role === 'SUPORTE') {
      return tx.lead.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          events: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });
    }

    if (session.role === 'GESTOR') {
      const integrators = await tx.organization.findMany({
        where: {
          managerId: session.organizationId,
          deletedAt: null,
        },
        select: { id: true },
      });
      const allowedOrgIds = [session.organizationId, ...integrators.map((integrator) => integrator.id)];

      return tx.lead.findMany({
        where: {
          assignedOrgId: { in: allowedOrgIds },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          events: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
        },
      });
    }

    return tx.lead.findMany({
      where: {
        assignedOrgId: session.organizationId,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        events: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
  });
}

/** Lista os integradores vinculados à carteira do gestor logado. */
export async function listGestorIntegrators(session: Session) {
  assertAuthorized(session, 'lead:read');

  return executeTenantTransaction(session, 'lead:read', async (tx) => {
    return tx.organization.findMany({
      where: {
        managerId: session.organizationId,
        kind: 'PARCEIRA',
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        isDistributor: true,
      },
      orderBy: { name: 'asc' },
    });
  });
}

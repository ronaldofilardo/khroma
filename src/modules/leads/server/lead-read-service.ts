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

    if (session.role === 'GESTOR' || session.role === 'COORDENADOR') {
      const [integrators, dddRoutes] = await Promise.all([
        tx.organization.findMany({
          where: { managerId: session.organizationId, deletedAt: null },
          select: { id: true },
        }),
        tx.dddRoute.findMany({
          where: { responsibleOrgId: session.organizationId, active: true },
          select: { ddd: true },
        }),
      ]);
      const allowedOrgIds = [session.organizationId, ...integrators.map((integrator) => integrator.id)];
      const activeDdds = dddRoutes.map((route) => route.ddd);
      const whereClause =
        activeDdds.length > 0
          ? { OR: [{ assignedOrgId: { in: allowedOrgIds } }, { status: 'UNROUTED' as const, ddd: { in: activeDdds } }] }
          : { assignedOrgId: { in: allowedOrgIds } };

      return tx.lead.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: { events: { orderBy: { createdAt: 'desc' }, take: 5 } },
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

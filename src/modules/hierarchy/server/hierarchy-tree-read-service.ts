import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { managerListWhere } from '@/modules/hierarchy/domain/hierarchy-manager-rules';

function serializeOrgCommission<T extends { commissionPercent: unknown }>(
  organizationRecord: T,
): T & { commissionPercent: number } {
  return {
    ...organizationRecord,
    commissionPercent: Number(organizationRecord.commissionPercent ?? 0),
  };
}

export async function listHierarchy(session: Session) {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    if (session.role === 'SUPORTE') {
      const managers = await tx.organization.findMany({
        where: managerListWhere(),
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
          integrators: {
            where: { deletedAt: null },
            include: {
              users: {
                where: { deletedAt: null },
                select: { id: true, fullName: true, email: true, role: true, status: true },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      });

      const unassignedIntegrators = await tx.organization.findMany({
        where: {
          kind: 'PARCEIRA',
          managerId: null,
          deletedAt: null,
          users: { some: { role: 'INTEGRADOR' } },
        },
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
        },
      });

      const routes = await tx.dddRoute.findMany({
        where: { active: true },
        select: { ddd: true, regionName: true, responsibleOrgId: true },
        orderBy: { ddd: 'asc' },
      });

      const managersWithRoutes = managers.map((manager) => ({
        ...serializeOrgCommission(manager),
        integrators: manager.integrators.map((integrator) => serializeOrgCommission(integrator)),
        routes: routes.filter((route) => route.responsibleOrgId === manager.id),
      }));

      const serializedUnassigned = unassignedIntegrators.map((integrator) =>
        serializeOrgCommission(integrator),
      );

      return { managers: managersWithRoutes, unassignedIntegrators: serializedUnassigned };
    }

    if (session.role === 'GESTOR') {
      const integrators = await tx.organization.findMany({
        where: { managerId: session.organizationId, deletedAt: null },
        include: {
          users: {
            where: { deletedAt: null },
            select: { id: true, fullName: true, email: true, role: true, status: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      const team = await tx.user.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        select: { id: true, fullName: true, email: true, role: true, status: true },
      });

      return {
        integrators: integrators.map((integrator) => serializeOrgCommission(integrator)),
        team,
      };
    }

    const team = await tx.user.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });

    return { team };
  });
}

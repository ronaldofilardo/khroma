import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  queryGestorHierarchyData,
  querySuporteHierarchyData,
  queryTeamMembers,
} from './hierarchy-tree-repository';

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
      const { managers, unassignedIntegrators, routes } = await querySuporteHierarchyData(tx);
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
      const { integrators, team } = await queryGestorHierarchyData(tx, session.organizationId);
      return {
        integrators: integrators.map((integrator) => serializeOrgCommission(integrator)),
        team,
      };
    }

    const team = await queryTeamMembers(tx, session.organizationId);
    return { team };
  });
}

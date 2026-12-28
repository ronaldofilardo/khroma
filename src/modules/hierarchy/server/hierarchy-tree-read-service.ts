import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  queryBlockedIntegratorIds,
  queryConsumerCountsByOrgIds,
  queryGestorHierarchyData,
  querySuporteHierarchyData,
  queryTeamMembers,
} from './hierarchy-tree-repository';

function serializeIntegrator<T extends { id: string; commissionPercent: unknown }>(
  organizationRecord: T,
  blockedIds: ReadonlySet<string>,
): T & { commissionPercent: number; isBlocked: boolean } {
  return {
    ...organizationRecord,
    commissionPercent: Number(organizationRecord.commissionPercent ?? 0),
    isBlocked: blockedIds.has(organizationRecord.id),
  };
}

export async function queryHierarchyInTx(tx: TenantTransaction, session: Session) {
  if (session.role === 'SUPORTE') {
    const { managers, unassignedIntegrators, routes } = await querySuporteHierarchyData(tx);
    const allIds = [
      ...managers.flatMap((mgr) => mgr.integrators.map((integ) => integ.id)),
      ...unassignedIntegrators.map((integ) => integ.id),
    ];
    const blockedIds = await queryBlockedIntegratorIds(tx, allIds);
    const managersWithRoutes = managers.map((manager) => ({
      ...manager,
      commissionPercent: Number(manager.commissionPercent ?? 0),
      integrators: manager.integrators.map((integ) => serializeIntegrator(integ, blockedIds)),
      routes: routes.filter((route) => route.responsibleOrgId === manager.id),
    }));
    return {
      managers: managersWithRoutes,
      unassignedIntegrators: unassignedIntegrators.map((integ) =>
        serializeIntegrator(integ, blockedIds),
      ),
    };
  }

  if (session.role === 'GESTOR') {
    const { integrators, team } = await queryGestorHierarchyData(tx, session.organizationId);
    const blockedIds = await queryBlockedIntegratorIds(
      tx,
      integrators.map((integ) => integ.id),
    );
    return {
      integrators: integrators.map((integ) => serializeIntegrator(integ, blockedIds)),
      team,
    };
  }

  const team = await queryTeamMembers(tx, session.organizationId);
  return { team };
}

export async function listHierarchy(session: Session) {
  assertAuthorized(session, 'organization:read');
  return executeTenantTransaction(session, 'organization:read', (tx) =>
    queryHierarchyInTx(tx, session),
  );
}

export async function listConsumerCountsByIntegrator(
  session: Session,
  integratorIds: readonly string[],
): Promise<Record<string, number>> {
  assertAuthorized(session, 'conta:read');
  if (integratorIds.length === 0) return {};
  return executeTenantTransaction(session, 'conta:read', (tx) =>
    queryConsumerCountsByOrgIds(tx, integratorIds),
  );
}

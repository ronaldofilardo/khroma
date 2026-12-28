import type { TenantTransaction } from '@/server/tenant-transaction';
import { managerListWhere } from '@/modules/hierarchy/domain/hierarchy-manager-rules';

const ACTIVE_USER_SELECT = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  status: true,
} as const;

export async function querySuporteHierarchyData(tx: TenantTransaction) {
  const [managers, unassignedIntegrators, routes] = await Promise.all([
    tx.organization.findMany({
      where: managerListWhere(),
      include: {
        users: { where: { deletedAt: null }, select: ACTIVE_USER_SELECT },
        integrators: {
          where: { deletedAt: null },
          include: { users: { where: { deletedAt: null }, select: ACTIVE_USER_SELECT } },
        },
      },
      orderBy: { name: 'asc' },
    }),
    tx.organization.findMany({
      where: {
        kind: 'PARCEIRA',
        managerId: null,
        deletedAt: null,
        users: { some: { role: 'INTEGRADOR' } },
      },
      include: { users: { where: { deletedAt: null }, select: ACTIVE_USER_SELECT } },
    }),
    tx.dddRoute.findMany({
      where: { active: true },
      select: { ddd: true, regionName: true, responsibleOrgId: true },
      orderBy: { ddd: 'asc' },
    }),
  ]);

  return { managers, unassignedIntegrators, routes };
}

export async function queryGestorHierarchyData(tx: TenantTransaction, organizationId: string) {
  const [integrators, team] = await Promise.all([
    tx.organization.findMany({
      where: { managerId: organizationId, deletedAt: null },
      include: { users: { where: { deletedAt: null }, select: ACTIVE_USER_SELECT } },
      orderBy: { name: 'asc' },
    }),
    tx.user.findMany({
      where: { organizationId, deletedAt: null },
      select: ACTIVE_USER_SELECT,
    }),
  ]);

  return { integrators, team };
}

export async function queryTeamMembers(tx: TenantTransaction, organizationId: string) {
  return tx.user.findMany({
    where: { organizationId, deletedAt: null },
    select: ACTIVE_USER_SELECT,
  });
}

export async function queryBlockedIntegratorIds(
  tx: TenantTransaction,
  integratorIds: readonly string[],
): Promise<Set<string>> {
  if (integratorIds.length === 0) return new Set();
  const blocks = await tx.accessBlock.findMany({
    where: { organizationId: { in: [...integratorIds] }, scope: 'INTEGRADOR', endedAt: null },
    select: { organizationId: true },
  });
  return new Set(blocks.map((block) => block.organizationId));
}

export async function queryConsumerCountsByOrgIds(
  tx: TenantTransaction,
  organizationIds: readonly string[],
): Promise<Record<string, number>> {
  if (organizationIds.length === 0) return {};
  const grouped = await tx.consumerAccount.groupBy({
    by: ['organizationId'],
    where: { organizationId: { in: [...organizationIds] }, deletedAt: null },
    _count: { _all: true },
  });
  return Object.fromEntries(grouped.map((row) => [row.organizationId, row._count._all]));
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

const OPEN_LEAD_STATUSES = ['NEW', 'UNROUTED', 'ASSIGNED'] as const;
const OPEN_LEAD_SET = new Set<string>(OPEN_LEAD_STATUSES);

export async function queryIntegratorOverviewSummaryTx(
  tx: TenantTransaction,
  organizationId: string,
) {
  const [accountsCount, activeAssetsCount, openLeadsCount] = await Promise.all([
    tx.consumerAccount.count({
      where: { organizationId, deletedAt: null },
    }),
    tx.contractItem.count({
      where: {
        organizationId,
        deletedAt: null,
        replacedByItemId: null,
        status: 'LIGADO',
      },
    }),
    tx.lead.count({
      where: {
        assignedOrgId: organizationId,
        status: { in: [...OPEN_LEAD_STATUSES] },
      },
    }),
  ]);
  return { accountsCount, activeAssetsCount, openLeadsCount };
}

export async function queryFuncionarioOverviewSummaryTx(
  tx: TenantTransaction,
  organizationId: string,
) {
  const [accountsCount, statusGroups] = await Promise.all([
    tx.consumerAccount.count({
      where: { organizationId, deletedAt: null },
    }),
    tx.contractItem.groupBy({
      by: ['status'],
      where: { organizationId, deletedAt: null, replacedByItemId: null },
      _count: { _all: true },
    }),
  ]);

  let activeAssetsCount = 0;
  let pendingAssetsCount = 0;
  for (const group of statusGroups) {
    if (group.status === 'LIGADO') activeAssetsCount += group._count._all;
    else pendingAssetsCount += group._count._all;
  }
  return { accountsCount, activeAssetsCount, pendingAssetsCount };
}

export async function queryCoordenadorOverviewSummaryTx(
  tx: TenantTransaction,
  session: Session,
) {
  const whereClause =
    session.role === 'SUPORTE'
      ? undefined
      : { assignedOrgId: session.organizationId };

  const groups = await tx.lead.groupBy({
    by: ['status'],
    where: whereClause,
    _count: { _all: true },
  });

  let totalLeads = 0;
  let openLeads = 0;
  let convertedLeads = 0;
  for (const group of groups) {
    totalLeads += group._count._all;
    if (OPEN_LEAD_SET.has(group.status)) openLeads += group._count._all;
    if (group.status === 'CONVERTED') convertedLeads += group._count._all;
  }
  return { totalLeads, openLeads, convertedLeads };
}

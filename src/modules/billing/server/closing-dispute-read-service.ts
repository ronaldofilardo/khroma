import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { findCurrentDeadlineConfig } from '@/modules/billing/domain/closing-deadline-rules';
import {
  mapDisputeRows,
  type OpenDisputeRow,
  type RawDisputeRecord,
} from './closing-dispute-row-mapper';

export type { OpenDisputeRow };

const DEFAULT_MIN_DAYS_BEFORE_DUE = 5;
const MAX_DISPUTE_ROWS = 200;

export async function queryOpenDisputesForManagerTx(
  tx: TenantTransaction,
  session: Session,
  statusFilter: 'ABERTA' | 'RESOLVIDAS' = 'ABERTA',
): Promise<OpenDisputeRow[]> {
  const managedOrgs =
    session.role === 'GESTOR'
      ? await tx.organization.findMany({
          where: { managerId: session.organizationId },
          select: { id: true },
        })
      : null;
  const managedIds = Array.isArray(managedOrgs) ? managedOrgs.map((org) => org.id) : [];
  const statusWhere =
    statusFilter === 'RESOLVIDAS'
      ? { in: ['CONFIRMADA' as const, 'CANCELADA' as const] }
      : ('ABERTA' as const);
  const whereClause =
    session.role === 'SUPORTE'
      ? { status: statusWhere }
      : { organizationId: { in: managedIds }, status: statusWhere };

  const disputes = (await tx.closingReportDispute.findMany({
    where: whereClause,
    orderBy: statusFilter === 'RESOLVIDAS' ? { resolvedAt: 'desc' } : { openedAt: 'asc' },
    take: MAX_DISPUTE_ROWS,
    select: {
      id: true,
      status: true,
      organizationId: true,
      managerId: true,
      reasonCode: true,
      reason: true,
      resolutionNote: true,
      openedAt: true,
      resolvedAt: true,
      report: { select: { period: true, status: true, cutoffDate: true, dueDate: true } },
      line: { select: { description: true, amount: true } },
    },
  })) as unknown as readonly RawDisputeRecord[];

  const orgIds = [
    ...new Set(
      disputes
        .flatMap((dispute) => [dispute.organizationId, dispute.managerId ?? null])
        .filter((id): id is string => id !== null),
    ),
  ];
  const [organizations, deadlineConfigs] = await Promise.all([
    orgIds.length
      ? tx.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
      : Promise.resolve([]),
    typeof tx.supportDeadlineConfig?.findMany === 'function'
      ? tx.supportDeadlineConfig.findMany({
          select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
        })
      : Promise.resolve([]),
  ]);
  const names = new Map(organizations.map((org) => [org.id, org.name]));
  const now = new Date();
  const minDaysBeforeDue =
    (Array.isArray(deadlineConfigs)
      ? findCurrentDeadlineConfig(deadlineConfigs, now)?.minDaysBeforeDue
      : null) ?? DEFAULT_MIN_DAYS_BEFORE_DUE;

  return mapDisputeRows(disputes, names, minDaysBeforeDue, now);
}

/** Contestações do fechamento (abertas ou resolvidas) para gestor da carteira ou SUPORTE. */
export async function listOpenDisputesForManager(
  session: Session,
  statusFilter: 'ABERTA' | 'RESOLVIDAS' = 'ABERTA',
): Promise<OpenDisputeRow[]> {
  assertAuthorized(session, 'closing:dispute:resolve');

  return executeTenantTransaction(session, 'closing:dispute:resolve', (tx) =>
    queryOpenDisputesForManagerTx(tx, session, statusFilter),
  );
}

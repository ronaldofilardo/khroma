import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { toNumber } from '@/modules/billing/server/amount';

interface OpenDisputeRow {
  readonly id: string;
  readonly integratorName: string;
  readonly period: string;
  readonly lineDescription: string;
  readonly lineAmount: number;
  readonly reason: string;
  readonly openedAt: string;
}

/** Contestações abertas para o gestor titular (ou para o SUPORTE quando integrador está sem gestor). */
export async function listOpenDisputesForManager(session: Session): Promise<OpenDisputeRow[]> {
  assertAuthorized(session, 'closing:dispute:resolve');

  return executeTenantTransaction(session, 'closing:dispute:resolve', async (tx) => {
    const managerFilter = session.role === 'SUPORTE' ? null : session.organizationId;
    const disputes = await tx.closingReportDispute.findMany({
      where: { managerId: managerFilter, status: 'ABERTA' },
      orderBy: { openedAt: 'asc' },
      select: {
        id: true,
        organizationId: true,
        reason: true,
        openedAt: true,
        report: { select: { period: true } },
        line: { select: { description: true, amount: true } },
      },
    });
    const integratorIds = [...new Set(disputes.map((dispute) => dispute.organizationId))];
    const organizations = await tx.organization.findMany({
      where: { id: { in: integratorIds } },
      select: { id: true, name: true },
    });
    const names = new Map(organizations.map((organization) => [organization.id, organization.name]));

    return disputes.map((dispute) => ({
      id: dispute.id,
      integratorName: names.get(dispute.organizationId) ?? 'Integrador',
      period: dispute.report.period,
      lineDescription: dispute.line.description,
      lineAmount: toNumber(dispute.line.amount),
      reason: dispute.reason,
      openedAt: dispute.openedAt.toISOString(),
    }));
  });
}

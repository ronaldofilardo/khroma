import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { toNumber } from '@/modules/billing/server/amount';

const DAY_MS = 86_400_000;

export interface OpenDisputeRow {
  readonly id: string;
  readonly integratorId: string;
  readonly integratorName: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly period: string;
  readonly lineDescription: string;
  readonly lineAmount: number;
  readonly reason: string;
  readonly openedAt: string;
  readonly daysOpen: number;
}

/** Contestações abertas para o gestor titular; SUPORTE vê todas (custódia + carteiras de gestores). */
export async function listOpenDisputesForManager(session: Session): Promise<OpenDisputeRow[]> {
  assertAuthorized(session, 'closing:dispute:resolve');

  return executeTenantTransaction(session, 'closing:dispute:resolve', async (tx) => {
    const whereClause =
      session.role === 'SUPORTE'
        ? { status: 'ABERTA' as const }
        : { managerId: session.organizationId, status: 'ABERTA' as const };

    const disputes = await tx.closingReportDispute.findMany({
      where: whereClause,
      orderBy: { openedAt: 'asc' },
      select: {
        id: true,
        organizationId: true,
        managerId: true,
        reason: true,
        openedAt: true,
        report: { select: { period: true } },
        line: { select: { description: true, amount: true } },
      },
    });

    const orgIds = [
      ...new Set(
        disputes
          .flatMap((dispute) => [dispute.organizationId, dispute.managerId])
          .filter((id): id is string => id !== null),
      ),
    ];
    const organizations = orgIds.length
      ? await tx.organization.findMany({
          where: { id: { in: orgIds } },
          select: { id: true, name: true },
        })
      : [];
    const names = new Map(organizations.map((organization) => [organization.id, organization.name]));
    const nowMs = Date.now();

    return disputes.map((dispute) => ({
      id: dispute.id,
      integratorId: dispute.organizationId,
      integratorName: names.get(dispute.organizationId) ?? 'Integrador',
      managerId: dispute.managerId,
      managerName: dispute.managerId ? (names.get(dispute.managerId) ?? 'Gestor') : null,
      period: dispute.report.period,
      lineDescription: dispute.line.description,
      lineAmount: toNumber(dispute.line.amount),
      reason: dispute.reason,
      openedAt: dispute.openedAt.toISOString(),
      daysOpen: Math.max(0, Math.floor((nowMs - dispute.openedAt.getTime()) / DAY_MS)),
    }));
  });
}

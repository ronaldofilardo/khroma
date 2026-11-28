import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export type IntegratorFinancialCardDto = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly totalBilled: number;
  readonly totalReceived: number;
  readonly totalOverdue: number;
  readonly overdueChargesCount: number;
};

export type GestorPortfolioFinancialSummaryDto = {
  readonly totalPortfolioBilled: number;
  readonly totalPortfolioReceived: number;
  readonly totalPortfolioOverdue: number;
  readonly overdueChargesTotalCount: number;
  readonly gestorCommissionPercent: number;
  readonly gestorEstimatedCommission: number;
  readonly integrators: readonly IntegratorFinancialCardDto[];
};

export async function getGestorPortfolioFinancialSummary(
  session: Session,
): Promise<GestorPortfolioFinancialSummaryDto> {
  assertAuthorized(session, 'billing:read');

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const gestorOrg = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { commissionPercent: true },
    });
    const commissionRate = Number(gestorOrg?.commissionPercent ?? 0);

    const integrators = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const integratorIds = integrators.map((integ) => integ.id);
    if (integratorIds.length === 0) {
      return {
        totalPortfolioBilled: 0,
        totalPortfolioReceived: 0,
        totalPortfolioOverdue: 0,
        overdueChargesTotalCount: 0,
        gestorCommissionPercent: commissionRate,
        gestorEstimatedCommission: 0,
        integrators: [],
      };
    }

    const charges = await tx.charge.findMany({
      where: { organizationId: { in: integratorIds }, deletedAt: null },
      select: { organizationId: true, status: true, totalAmount: true },
    });

    const breakdownMap = new Map<string, { billed: number; received: number; overdue: number; overdueCount: number }>();
    integratorIds.forEach((id) => breakdownMap.set(id, { billed: 0, received: 0, overdue: 0, overdueCount: 0 }));

    let globalBilled = 0;
    let globalReceived = 0;
    let globalOverdue = 0;
    let globalOverdueCount = 0;

    for (const charge of charges) {
      const amount = Number(charge.totalAmount);
      globalBilled += amount;
      const bucket = breakdownMap.get(charge.organizationId);
      if (bucket) bucket.billed += amount;

      if (charge.status === 'PAGA') {
        globalReceived += amount;
        if (bucket) bucket.received += amount;
      } else if (charge.status === 'VENCIDA') {
        globalOverdue += amount;
        globalOverdueCount += 1;
        if (bucket) {
          bucket.overdue += amount;
          bucket.overdueCount += 1;
        }
      }
    }

    const integratorBreakdown: IntegratorFinancialCardDto[] = integrators.map((integ) => {
      const stats = breakdownMap.get(integ.id) ?? { billed: 0, received: 0, overdue: 0, overdueCount: 0 };
      return {
        integratorId: integ.id,
        integratorName: integ.name,
        totalBilled: stats.billed,
        totalReceived: stats.received,
        totalOverdue: stats.overdue,
        overdueChargesCount: stats.overdueCount,
      };
    });

    return {
      totalPortfolioBilled: globalBilled,
      totalPortfolioReceived: globalReceived,
      totalPortfolioOverdue: globalOverdue,
      overdueChargesTotalCount: globalOverdueCount,
      gestorCommissionPercent: commissionRate,
      gestorEstimatedCommission: (globalReceived * commissionRate) / 100,
      integrators: integratorBreakdown,
    };
  });
}

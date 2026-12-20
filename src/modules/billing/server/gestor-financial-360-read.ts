import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { aggregateGestorPortfolio } from '@/modules/billing/domain/gestor-financial-360-rules';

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
    const [gestorOrg, integrators] = await Promise.all([
      tx.organization.findUnique({
        where: { id: session.organizationId },
        select: { commissionPercent: true },
      }),
      tx.organization.findMany({
        where: { managerId: session.organizationId, deletedAt: null },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const commissionRate = Number(gestorOrg?.commissionPercent ?? 0);
    const integratorIds = integrators.map((integ) => integ.id);
    if (integratorIds.length === 0) {
      return aggregateGestorPortfolio({ integrators: [], groupedCharges: [], commissionRate });
    }

    const groupedCharges = await tx.charge.groupBy({
      by: ['organizationId', 'status'],
      where: { organizationId: { in: integratorIds }, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null },
      _sum: { totalAmount: true },
      _count: { _all: true },
    });

    return aggregateGestorPortfolio({ integrators, groupedCharges, commissionRate });
  });
}

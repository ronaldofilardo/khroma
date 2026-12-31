import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { aggregateGestorPortfolio } from '@/modules/billing/domain/gestor-financial-360-rules';

export type IntegratorFinancialCardDto = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly closingBilled: number;
  readonly closingPaid: number;
  readonly closingOverdue: number;
  readonly overdueClosingsCount: number;
  readonly overdueComodatoCount: number;
};

export type GestorPortfolioFinancialSummaryDto = {
  readonly totalB2bBilled: number;
  readonly totalB2bPaid: number;
  readonly totalB2bOverdue: number;
  readonly overdueClosingsTotalCount: number;
  readonly overdueComodatoTotalCount: number;
  readonly integrators: readonly IntegratorFinancialCardDto[];
};

export async function getGestorPortfolioFinancialSummary(
  session: Session,
  now: Date = new Date(),
): Promise<GestorPortfolioFinancialSummaryDto> {
  assertAuthorized(session, 'billing:read');

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const integrators = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const integratorIds = integrators.map((integ) => integ.id);
    if (integratorIds.length === 0) {
      return aggregateGestorPortfolio({ integrators: [], closings: [], overdueComodatos: [], now });
    }

    const [closings, overdueComodatos] = await Promise.all([
      tx.closingReport.findMany({
        where: {
          organizationId: { in: integratorIds },
          status: { notIn: ['CANCELADO', 'SUBSTITUIDO'] },
        },
        select: { organizationId: true, status: true, totalAmount: true, cutoffDate: true, dueDate: true },
      }),
      tx.comodatoInstallment.groupBy({
        by: ['organizationId'],
        where: { organizationId: { in: integratorIds }, status: 'VENCIDA' },
        _count: { _all: true },
      }),
    ]);

    return aggregateGestorPortfolio({ integrators, closings, overdueComodatos, now });
  });
}

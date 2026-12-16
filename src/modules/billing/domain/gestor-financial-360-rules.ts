export type GroupedChargeStat = {
  readonly organizationId: string;
  readonly status: string;
  readonly _sum: { readonly totalAmount: unknown };
  readonly _count: { readonly _all: number };
};

export type IntegratorRef = { readonly id: string; readonly name: string };

type Bucket = { billed: number; received: number; overdue: number; overdueCount: number };

export function aggregateGestorPortfolio(input: {
  readonly integrators: readonly IntegratorRef[];
  readonly groupedCharges: readonly GroupedChargeStat[];
  readonly commissionRate: number;
}) {
  const buckets = new Map<string, Bucket>(
    input.integrators.map((integ) => [integ.id, { billed: 0, received: 0, overdue: 0, overdueCount: 0 }]),
  );
  let totalPortfolioBilled = 0;
  let totalPortfolioReceived = 0;
  let totalPortfolioOverdue = 0;
  let overdueChargesTotalCount = 0;

  for (const row of input.groupedCharges) {
    const amount = Number(row._sum.totalAmount ?? 0);
    const count = row._count._all;
    const bucket = buckets.get(row.organizationId);
    totalPortfolioBilled += amount;
    if (bucket) bucket.billed += amount;
    if (row.status === 'PAGA') {
      totalPortfolioReceived += amount;
      if (bucket) bucket.received += amount;
    } else if (row.status === 'VENCIDA') {
      totalPortfolioOverdue += amount;
      overdueChargesTotalCount += count;
      if (bucket) {
        bucket.overdue += amount;
        bucket.overdueCount += count;
      }
    }
  }

  return {
    totalPortfolioBilled,
    totalPortfolioReceived,
    totalPortfolioOverdue,
    overdueChargesTotalCount,
    gestorCommissionPercent: input.commissionRate,
    gestorEstimatedCommission: (totalPortfolioReceived * input.commissionRate) / 100,
    integrators: input.integrators.map((integ) => {
      const stats = buckets.get(integ.id)!;
      return {
        integratorId: integ.id,
        integratorName: integ.name,
        totalBilled: stats.billed,
        totalReceived: stats.received,
        totalOverdue: stats.overdue,
        overdueChargesCount: stats.overdueCount,
      };
    }),
  };
}

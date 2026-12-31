import { classifyClosingHealth } from './gestor-health-rules';

type ClosingStat = { readonly organizationId: string; readonly status: string; readonly totalAmount: unknown; readonly cutoffDate: Date | null; readonly dueDate: Date | null };
type OverdueComodatoStat = { readonly organizationId: string; readonly _count: { readonly _all: number } };
type IntegratorRef = { readonly id: string; readonly name: string };
type Bucket = { billed: number; paid: number; overdue: number; overdueClosings: number; overdueComodatos: number };

export function aggregateGestorPortfolio(input: {
  readonly integrators: readonly IntegratorRef[];
  readonly closings: readonly ClosingStat[];
  readonly overdueComodatos: readonly OverdueComodatoStat[];
  readonly now: Date;
}) {
  const buckets = new Map<string, Bucket>(
    input.integrators.map((integ) => [integ.id, { billed: 0, paid: 0, overdue: 0, overdueClosings: 0, overdueComodatos: 0 }]),
  );
  let totalB2bBilled = 0, totalB2bPaid = 0, totalB2bOverdue = 0, overdueClosingsTotalCount = 0, overdueComodatoTotalCount = 0;

  for (const report of input.closings) {
    const amount = Number(report.totalAmount ?? 0);
    const bucket = buckets.get(report.organizationId);
    totalB2bBilled += amount;
    if (bucket) bucket.billed += amount;
    if (report.status === 'QUITADO') {
      totalB2bPaid += amount;
      if (bucket) bucket.paid += amount;
    } else if (classifyClosingHealth(report, input.now) === 'ATRASADO') {
      totalB2bOverdue += amount;
      overdueClosingsTotalCount += 1;
      if (bucket) { bucket.overdue += amount; bucket.overdueClosings += 1; }
    }
  }

  for (const row of input.overdueComodatos) {
    overdueComodatoTotalCount += row._count._all;
    const bucket = buckets.get(row.organizationId);
    if (bucket) bucket.overdueComodatos += row._count._all;
  }

  return {
    totalB2bBilled,
    totalB2bPaid,
    totalB2bOverdue,
    overdueClosingsTotalCount,
    overdueComodatoTotalCount,
    integrators: input.integrators.map((integ) => {
      const stats = buckets.get(integ.id)!;
      return {
        integratorId: integ.id, integratorName: integ.name,
        closingBilled: stats.billed, closingPaid: stats.paid, closingOverdue: stats.overdue,
        overdueClosingsCount: stats.overdueClosings, overdueComodatoCount: stats.overdueComodatos,
      };
    }),
  };
}

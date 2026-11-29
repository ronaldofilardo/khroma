import { toNumber } from '@/modules/billing/server/amount';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

export type DistributionRowDto = {
  readonly id: string;
  readonly productName: string;
  readonly actor: string;
  readonly role: string;
  readonly sharePercent: number;
  readonly baseAmount: number;
  readonly amount: number;
  readonly status: string;
};

export type DistributionPayload = {
  readonly rows: readonly DistributionRowDto[];
  readonly feeExcludedTotal: number;
  readonly margin: {
    readonly paidToSupport: number;
    readonly receivedFromConsumers: number;
    readonly grossMargin: number;
  } | null;
};

export async function getFaturamentoDistribution(
  tx: TenantTransaction,
  session: Session,
  reports: readonly { readonly status: string; readonly totalAmount: { toString(): string } }[],
  charges: readonly { readonly status: string; readonly totalAmount: { toString(): string } }[],
  period?: string,
): Promise<DistributionPayload> {
  const foundRuns = await tx.distributionRun.findMany({
    where: {
      ...(period ? { period } : {}),
    },
    include: {
      lines: {
        where: session.scope === 'GESTOR' ? { actorOrgId: session.organizationId } : {},
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { period: 'desc' },
  });
  const distributionRuns = Array.isArray(foundRuns) ? foundRuns : [];

  const rows: DistributionRowDto[] = [];
  let feeExcludedTotal = 0;

  for (const run of distributionRuns) {
    feeExcludedTotal += toNumber(run.feeExcludedAmount);
    for (const line of run.lines) {
      rows.push({
        id: line.id,
        productName: run.productName,
        actor: line.actor,
        role: line.role,
        sharePercent: toNumber(line.sharePercent),
        baseAmount: toNumber(line.baseAmount),
        amount: toNumber(line.amount),
        status: line.status,
      });
    }
  }

  let margin: DistributionPayload['margin'] = null;
  if (session.scope === 'INTEGRADOR') {
    const paidToSupport = reports
      .filter((report) => report.status === 'QUITADO')
      .reduce((sum, report) => sum + toNumber(report.totalAmount), 0);
    const receivedFromConsumers = charges
      .filter((charge) => charge.status === 'PAGA')
      .reduce((sum, charge) => sum + toNumber(charge.totalAmount), 0);
    margin = {
      paidToSupport,
      receivedFromConsumers,
      grossMargin: Math.round((receivedFromConsumers - paidToSupport) * 100) / 100,
    };
  }

  return { rows, feeExcludedTotal, margin };
}

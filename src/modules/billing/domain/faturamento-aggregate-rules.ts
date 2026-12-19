import type { FaturamentoHealthSummary } from './faturamento-types';

export type ChargeStatusGroup = {
  readonly status?: string;
  readonly _sum?: { readonly totalAmount?: unknown };
};

export type ServiceStatusGroup = {
  readonly activationStatus?: string;
  readonly _count?: { readonly _all?: number };
};

export function computeHealthSummaryFromGroups(input: {
  readonly chargeGroups: readonly ChargeStatusGroup[];
  readonly serviceGroups: readonly ServiceStatusGroup[];
}): FaturamentoHealthSummary {
  let totalBilled = 0;
  let totalReceived = 0;
  let totalOverdue = 0;

  for (const row of input.chargeGroups) {
    const amount = Number(row._sum?.totalAmount ?? 0);
    totalBilled += amount;
    if (row.status === 'PAGA') totalReceived += amount;
    if (row.status === 'VENCIDA') totalOverdue += amount;
  }

  const serviceCounts = new Map<string, number>();
  for (const row of input.serviceGroups) {
    if (row.activationStatus) {
      serviceCounts.set(row.activationStatus, row._count?._all ?? 0);
    }
  }

  return {
    totalBilled: Math.round(totalBilled * 100) / 100,
    totalReceived: Math.round(totalReceived * 100) / 100,
    totalOverdue: Math.round(totalOverdue * 100) / 100,
    waitingActivationCount:
      (serviceCounts.get('AGUARDANDO_PAGAMENTO') ?? 0) +
      (serviceCounts.get('AGUARDANDO_LOCALIZACAO') ?? 0),
    activatedCount: serviceCounts.get('ATIVO') ?? 0,
    blockedCount: serviceCounts.get('BLOQUEADO') ?? 0,
    deactivatedCount: serviceCounts.get('DESATIVADO') ?? 0,
  };
}

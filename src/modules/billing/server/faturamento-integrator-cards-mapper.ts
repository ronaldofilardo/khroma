import { resolveIntegratorOperationalStatus, type IntegratorOperationalStatus } from '@/modules/hierarchy/domain/integrator-status-rules';
import { canConfirmPayment, canSendBoleto } from '@/modules/billing/domain/activation-workflow-rules';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
import { toNumber } from '@/modules/billing/server/amount';
import type { queryIntegratorCardsRaw } from './faturamento-integrator-cards-repository';

export interface IntegratorBillingCardDto {
  readonly id: string;
  readonly name: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly inCustody: boolean;
  readonly settlementDay: number | null;
  readonly operationalStatus: IntegratorOperationalStatus;
  readonly isBlocked: boolean;
  readonly awaitingBoletoCount: number;
  readonly awaitingConfirmationCount: number;
  readonly closing: {
    readonly id: string;
    readonly version: number;
    readonly status: string;
    readonly cutoffDate: string | null;
    readonly dueDate: string | null;
    readonly netAmount: number;
    readonly openDisputesCount: number;
  } | null;
}

type RawResult = Awaited<ReturnType<typeof queryIntegratorCardsRaw>>;

export function buildIntegratorBillingCard(
  org: RawResult['integrators'][number],
  raw: RawResult,
  blockedSet: ReadonlySet<string>,
  paidMap: ReadonlyMap<string, number>,
  reportByOrg: ReadonlyMap<string, RawResult['reports'][number]>,
): IntegratorBillingCardDto {
  const statusSummary = resolveIntegratorOperationalStatus({
    users: org.users,
    inCustody: org.inCustody,
    isBlocked: blockedSet.has(org.id),
    settlementDay: org.settlementDay,
  });

  let awaitingBoletoCount = 0;
  let awaitingConfirmationCount = 0;
  for (const charge of raw.openCharges) {
    if (charge.organizationId !== org.id) continue;
    const priorPaid = paidMap.get(charge.consumerAccountId) ?? 0;
    if (!isActivationCharge({ priorPaidChargesCount: priorPaid, split: charge.split })) continue;
    const view = { ...charge, priorPaidChargesCount: priorPaid };
    if (canSendBoleto(view)) awaitingBoletoCount += 1;
    if (canConfirmPayment(view)) awaitingConfirmationCount += 1;
  }

  const rep = reportByOrg.get(org.id) ?? null;
  return {
    id: org.id,
    name: org.name,
    managerId: org.managerId,
    managerName: org.manager?.name ?? null,
    inCustody: org.inCustody,
    settlementDay: org.settlementDay,
    operationalStatus: statusSummary.status,
    isBlocked: statusSummary.isBlocked,
    awaitingBoletoCount,
    awaitingConfirmationCount,
    closing: rep
      ? {
          id: rep.id,
          version: rep.version,
          status: rep.status,
          cutoffDate: rep.cutoffDate ? rep.cutoffDate.toISOString() : null,
          dueDate: rep.dueDate ? rep.dueDate.toISOString() : null,
          netAmount: Math.max(toNumber(rep.totalAmount) - toNumber(rep.heldAmount), 0),
          openDisputesCount: rep.disputes.length,
        }
      : null,
  };
}

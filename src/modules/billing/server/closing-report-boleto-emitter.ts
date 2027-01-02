import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { toNumber } from '@/modules/billing/server/amount';
import { addDays, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { computeChargedAmount } from '@/modules/billing/domain/closing-cycle-rules';
import {
  findCurrentDeadlineConfig,
  getDueDateAheadError,
  resolveSettlementDueDate,
} from '@/modules/billing/domain/closing-deadline-rules';
import { createAsaasBoleto } from './asaas-charge-creator';
import { ensureGlobalAsaasCustomerForOrg } from './asaas-global-customer-resolver';
import { snapshotClosingDisputesForEmission } from './closing-report-emission-guard';

export type PreparedClosingEmission =
  | {
      readonly mode: 'ZERO';
      readonly total: number;
      readonly excludedAmount: number;
      readonly openDisputes: number;
      readonly openDisputeIds: readonly string[];
    }
  | {
      readonly mode: 'BOLETO';
      readonly total: number;
      readonly excludedAmount: number;
      readonly chargedAmount: number;
      readonly dueDate: Date;
      readonly includedConfirmedDisputeIds: readonly string[];
      readonly openDisputeIds: readonly string[];
    };

/** Fase A (somente leitura na tx): calcula saldo líquido e vencimento do fechamento. */
export async function prepareClosingReportEmission(
  tx: TenantTransaction,
  params: {
    readonly reportId: string;
    readonly organizationId: string;
    readonly period: string;
    readonly totalAmount: { toString(): string };
    readonly now: Date;
    readonly allowEarlyDueDateBump?: boolean;
  },
): Promise<PreparedClosingEmission> {
  const excluded = await tx.closingReportDispute.findMany({
    where: { reportId: params.reportId, status: { in: ['ABERTA', 'CANCELADA'] } },
    select: { id: true, status: true, line: { select: { amount: true } } },
  });
  const excludedAmount = sumAmounts(excluded.map((dispute) => toNumber(dispute.line.amount)));
  const total = toNumber(params.totalAmount);
  const chargedAmount = computeChargedAmount(total, excludedAmount);
  if (chargedAmount <= 0) {
    const openRows = excluded.filter((dispute) => dispute.status === 'ABERTA');
    return { mode: 'ZERO', total, excludedAmount, openDisputes: openRows.length, openDisputeIds: openRows.map((dispute) => dispute.id) };
  }

  const organization = await tx.organization.findUnique({
    where: { id: params.organizationId },
    select: { settlementDay: true },
  });
  if (organization?.settlementDay == null) {
    throw new ValidationError('Integrador sem data de acerto cadastrada. Cadastre antes de emitir o fechamento.');
  }

  const deadlines = await tx.supportDeadlineConfig.findMany({
    select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
  });
  const deadline = findCurrentDeadlineConfig(deadlines, params.now);
  if (deadline === null) {
    throw new ValidationError('Prazos de fechamento ainda não configurados pelo SUPORTE.');
  }

  let dueDate = resolveSettlementDueDate(params.period, organization.settlementDay);
  const dueError = getDueDateAheadError({ dueDate, now: params.now, minDaysBeforeDue: deadline.minDaysBeforeDue });
  if (dueError !== null) {
    if (!params.allowEarlyDueDateBump) throw new ValidationError(dueError, { dueDate: [dueError] });
    dueDate = addDays(params.now, deadline.minDaysBeforeDue);
  }
  const snapshot = await snapshotClosingDisputesForEmission(tx, params.reportId);
  return {
    mode: 'BOLETO', total, excludedAmount, chargedAmount, dueDate,
    includedConfirmedDisputeIds: snapshot.includedConfirmedDisputeIds,
    openDisputeIds: snapshot.openDisputeIds,
  };
}

/** Fase B (fora da transação Prisma — R-40): resolve cliente e cria boleto real no Asaas. */
export async function issueClosingReportBoleto(params: {
  readonly reportId: string;
  readonly organizationId: string;
  readonly period: string;
  readonly chargedAmount: number;
  readonly dueDate: Date;
}): Promise<string> {
  const asaasCustomerId = await ensureGlobalAsaasCustomerForOrg(params.organizationId);
  return createAsaasBoleto({
    amount: params.chargedAmount,
    dueDate: params.dueDate,
    description: `Fechamento ${params.period}`,
    externalReference: params.reportId,
    asaasCustomerId,
  });
}

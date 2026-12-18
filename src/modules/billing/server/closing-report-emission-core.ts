import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { toNumber } from '@/modules/billing/server/amount';
import { addDays, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { computeChargedAmount } from '@/modules/billing/domain/closing-cycle-rules';
import {
  findCurrentDeadlineConfig,
  getDueDateAheadError,
  resolveSettlementDueDate,
} from '@/modules/billing/domain/closing-deadline-rules';
import { createAsaasBoleto } from '@/modules/billing/server/asaas-charge-creator';
import { emitZeroBalanceClosingReport } from '@/modules/billing/server/closing-report-zero-settlement';

type EmissionReportSnapshot = {
  readonly id: string;
  readonly organizationId: string;
  readonly status: string;
  readonly period: string;
  readonly totalAmount: { toString(): string };
};

export interface EmitClosingCoreInput {
  readonly report: EmissionReportSnapshot;
  readonly actorUserId: string;
  readonly now: Date;
  readonly allowEarlyDueDateBump?: boolean;
  readonly acceptedAt?: Date;
  readonly acceptedBy?: string;
}

/** Núcleo compartilhado de emissão do fechamento (SUPORTE pós-corte ou INTEGRADOR antecipado). */
export async function emitClosingReportCore(tx: TenantTransaction, input: EmitClosingCoreInput) {
  const { report, now } = input;
  const excluded = await tx.closingReportDispute.findMany({
    where: { reportId: report.id, status: { in: ['ABERTA', 'CANCELADA'] } },
    select: { status: true, line: { select: { amount: true } } },
  });
  const excludedAmount = sumAmounts(excluded.map((dispute) => toNumber(dispute.line.amount)));
  const total = toNumber(report.totalAmount);
  const chargedAmount = computeChargedAmount(total, excludedAmount);
  const acceptStamp = input.acceptedAt
    ? { acceptedAt: input.acceptedAt, acceptedBy: input.acceptedBy ?? input.actorUserId }
    : {};

  if (chargedAmount <= 0) {
    const openDisputes = excluded.filter((dispute) => dispute.status === 'ABERTA').length;
    return emitZeroBalanceClosingReport(tx, {
      reportId: report.id,
      organizationId: report.organizationId,
      previousStatus: report.status,
      total,
      excludedAmount,
      openDisputes,
      actorUserId: input.actorUserId,
      now,
      acceptStamp,
    });
  }

  const organization = await tx.organization.findUnique({
    where: { id: report.organizationId },
    select: { settlementDay: true },
  });
  if (organization?.settlementDay == null) {
    throw new ValidationError('Integrador sem data de acerto cadastrada. Cadastre antes de emitir o fechamento.');
  }

  const deadlines = await tx.supportDeadlineConfig.findMany({
    select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
  });
  const deadline = findCurrentDeadlineConfig(deadlines, now);
  if (deadline === null) {
    throw new ValidationError('Prazos de fechamento ainda não configurados pelo SUPORTE.');
  }

  let dueDate = resolveSettlementDueDate(report.period, organization.settlementDay);
  const dueError = getDueDateAheadError({ dueDate, now, minDaysBeforeDue: deadline.minDaysBeforeDue });
  if (dueError !== null) {
    if (!input.allowEarlyDueDateBump) throw new ValidationError(dueError, { dueDate: [dueError] });
    dueDate = addDays(now, deadline.minDaysBeforeDue);
  }

  await tx.closingReportDispute.updateMany({
    where: { reportId: report.id, status: 'CONFIRMADA', chargedAt: null },
    data: { chargedAt: now },
  });
  const asaasChargeId = await createAsaasBoleto({
    amount: chargedAmount,
    dueDate,
    description: `Fechamento ${report.period}`,
    externalReference: report.id,
  });
  const updated = await tx.closingReport.update({
    where: { id: report.id },
    data: { status: 'AGUARDANDO_PAGAMENTO', dueDate, heldAmount: excludedAmount, asaasChargeId, ...acceptStamp },
  });
  await recordAudit(tx, input.actorUserId, report.organizationId, {
    action: 'EMIT_CLOSING_REPORT',
    entityType: 'ClosingReport',
    entityId: report.id,
    before: { status: report.status },
    after: { status: updated.status, dueDate: updated.dueDate, total, excludedAmount, chargedAmount },
  });
  return updated;
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { ConflictError } from '@/server/errors';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import { emitZeroBalanceClosingReport } from '@/modules/billing/server/closing-report-zero-settlement';
import type { PreparedClosingEmission } from './closing-report-boleto-emitter';
import { notifyClosingReportCommitted } from './billing-closing-notifications';
import { assertOpenDisputesUnchanged } from './closing-report-emission-guard';

type EmissionReportSnapshot = {
  readonly id: string;
  readonly organizationId: string;
  readonly status: string;
  readonly period: string;
  readonly totalAmount: { toString(): string };
};

interface CommitClosingCoreInput {
  readonly report: EmissionReportSnapshot;
  readonly prepared: PreparedClosingEmission;
  readonly asaasChargeId: string | null;
  readonly actorUserId: string;
  readonly now: Date;
  readonly acceptedAt?: Date;
  readonly acceptedBy?: string;
}

/** Fase C (somente escrita na tx): persiste resultado da emissão do fechamento sem HTTP externo. */
export async function commitClosingReportCore(tx: TenantTransaction, input: CommitClosingCoreInput) {
  const { report, prepared, now } = input;
  const acceptStamp = input.acceptedAt
    ? { acceptedAt: input.acceptedAt, acceptedBy: input.acceptedBy ?? input.actorUserId }
    : {};

  await assertOpenDisputesUnchanged(tx, report.id, prepared.openDisputeIds);
  if (prepared.mode === 'ZERO') {
    return emitZeroBalanceClosingReport(tx, {
      reportId: report.id,
      organizationId: report.organizationId,
      previousStatus: report.status,
      total: prepared.total,
      excludedAmount: prepared.excludedAmount,
      openDisputes: prepared.openDisputes,
      actorUserId: input.actorUserId,
      now,
      acceptStamp,
    });
  }

  if (prepared.includedConfirmedDisputeIds.length > 0) {
    await tx.closingReportDispute.updateMany({
      where: {
        id: { in: [...prepared.includedConfirmedDisputeIds] },
        reportId: report.id,
        status: 'CONFIRMADA',
        chargedAt: null,
      },
      data: { chargedAt: now },
    });
  }
  let updated;
  try {
    updated = await tx.closingReport.update({
      where: { id: report.id, status: 'GERADO' },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: prepared.dueDate,
        heldAmount: prepared.excludedAmount,
        asaasChargeId: input.asaasChargeId,
        ...acceptStamp,
      },
    });
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      throw new ConflictError('Fechamento já emitido ou substituído.');
    }
    throw error;
  }
  await recordAudit(tx, input.actorUserId, report.organizationId, {
    action: 'EMIT_CLOSING_REPORT',
    entityType: 'ClosingReport',
    entityId: report.id,
    before: { status: report.status },
    after: {
      status: updated.status,
      dueDate: updated.dueDate,
      total: prepared.total,
      excludedAmount: prepared.excludedAmount,
      chargedAmount: prepared.chargedAmount,
    },
  });
  await notifyClosingReportCommitted(tx, {
    reportId: report.id, organizationId: report.organizationId, period: report.period,
    acceptedByIntegrator: Boolean(input.acceptedAt), actorId: input.actorUserId,
  });
  return updated;
}

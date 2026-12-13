import { randomUUID } from 'node:crypto';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { toNumber } from '@/modules/billing/server/amount';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { reportIdInputSchema } from '@/modules/billing/types';
import { computeChargedAmount, getEmissionError } from '@/modules/billing/domain/closing-cycle-rules';
import {
  findCurrentDeadlineConfig,
  getDueDateAheadError,
  resolveSettlementDueDate,
} from '@/modules/billing/domain/closing-deadline-rules';

/** Cobrança principal do fechamento, emitida pelo SUPORTE depois do corte da contestação. */
export async function emitClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para emissão.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const now = new Date();
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId },
      select: { id: true, organizationId: true, status: true, period: true, totalAmount: true, cutoffDate: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const reportWindow = { status: report.status, cutoffDate: report.cutoffDate, now };
    const emissionError = getEmissionError(reportWindow);
    if (emissionError !== null) throw new ConflictError(emissionError);

    const excluded = await tx.closingReportDispute.findMany({
      where: { reportId: report.id, status: { in: ['ABERTA', 'CANCELADA'] } },
      select: { line: { select: { amount: true } } },
    });
    const excludedAmount = sumAmounts(excluded.map((dispute) => toNumber(dispute.line.amount)));
    const total = toNumber(report.totalAmount);
    const chargedAmount = computeChargedAmount(total, excludedAmount);
    if (chargedAmount <= 0) {
      throw new ConflictError('Não há saldo líquido a cobrar neste fechamento após contestações.');
    }

    const organization = await tx.organization.findUnique({
      where: { id: report.organizationId },
      select: { settlementDay: true },
    });
    if (organization?.settlementDay == null) {
      throw new ValidationError(
        'Integrador sem data de acerto cadastrada. Cadastre antes de emitir o fechamento.',
      );
    }

    const deadlines = await tx.supportDeadlineConfig.findMany({
      select: {
        id: true,
        version: true,
        contestationDays: true,
        minDaysBeforeDue: true,
        validFrom: true,
        validTo: true,
      },
    });
    const deadline = findCurrentDeadlineConfig(deadlines, now);
    if (deadline === null) {
      throw new ValidationError('Prazos de fechamento ainda não configurados pelo SUPORTE.');
    }

    const dueDate = resolveSettlementDueDate(report.period, organization.settlementDay);
    const dueError = getDueDateAheadError({ dueDate, now, minDaysBeforeDue: deadline.minDaysBeforeDue });
    if (dueError !== null) throw new ValidationError(dueError, { dueDate: [dueError] });

    // Contestações já confirmadas entram nesta cobrança; ficam marcadas como cobradas.
    await tx.closingReportDispute.updateMany({
      where: { reportId: report.id, status: 'CONFIRMADA', chargedAt: null },
      data: { chargedAt: now },
    });

    const updated = await tx.closingReport.update({
      where: { id: report.id },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate,
        heldAmount: excludedAmount,
        asaasChargeId: `asaas_sim_${randomUUID()}`,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'EMIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: {
        status: updated.status,
        dueDate: updated.dueDate,
        total,
        excludedAmount,
        chargedAmount,
      },
    });

    return updated;
  });
}

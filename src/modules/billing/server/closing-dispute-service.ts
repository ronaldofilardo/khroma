import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';
import { DISPUTE_REASON_CODES, isLineContestable, validateDisputeReason } from '@/modules/billing/domain/closing-dispute-reason-rules';
import { notifyClosingDisputeOpened } from './billing-closing-notifications';

const openDisputeInputSchema = z.object({
  lineId: z.string().uuid('ID da linha inválido.'),
  reasonCode: z.enum(DISPUTE_REASON_CODES).default('OUTRA'),
  reason: z.string().trim().max(500).optional(),
});

/** O integrador contesta só a linha que diverge; o caso vai para o gestor (ou SUPORTE se em custódia). */
export async function openClosingDispute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute');
  assertIntegratorScope(session);

  const parsed = openDisputeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para contestação.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const resolvedReason = validateDisputeReason(input.reasonCode, input.reason);
  if (!resolvedReason.ok) {
    throw new ValidationError(resolvedReason.error, { reason: [resolvedReason.error] });
  }

  return executeTenantTransaction(session, 'closing:dispute', async (tx) => {
    const line = await tx.closingReportLine.findFirst({
      where: { id: input.lineId, organizationId: session.organizationId },
      select: { id: true, reportId: true, type: true, informational: true, licenseCycle: true },
    });
    if (line === null) throw new NotFoundError('Linha não encontrada.');
    if (line.informational === true) {
      throw new ConflictError('Linhas informativas da 1ª licença não podem ser contestadas.');
    }
    if (!isLineContestable(line)) {
      throw new ConflictError('Apenas linhas de licença (2ª ou 3ª+ parcela) podem ser contestadas.');
    }

    if (typeof tx.$queryRaw === 'function') {
      await tx.$queryRaw`SELECT "id" FROM "closing_reports" WHERE "id" = ${line.reportId}::uuid FOR UPDATE`;
    }
    const report = await tx.closingReport.findFirst({
      where: { id: line.reportId, organizationId: session.organizationId },
      select: { id: true, status: true, cutoffDate: true, managerId: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const windowError = getContestationError({ status: report.status, cutoffDate: report.cutoffDate, now: new Date() });
    if (windowError !== null) throw new ConflictError(windowError);

    const existing = await tx.closingReportDispute.findFirst({
      where: { lineId: line.id },
      select: { id: true },
    });
    if (existing !== null) throw new ConflictError('Esta linha já possui contestação registrada.');

    const liveOrg =
      typeof tx.organization?.findUnique === 'function'
        ? await tx.organization.findUnique({
            where: { id: session.organizationId },
            select: { managerId: true },
          })
        : null;
    const effectiveManagerId = liveOrg !== null && liveOrg !== undefined ? liveOrg.managerId : report.managerId;

    let dispute;
    try {
      dispute = await tx.closingReportDispute.create({
        data: {
          reportId: report.id,
          lineId: line.id,
          organizationId: session.organizationId,
          managerId: effectiveManagerId,
          reasonCode: input.reasonCode,
          reason: resolvedReason.reason,
          openedBy: session.userId,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError('Esta linha já possui contestação registrada.');
      }
      throw error;
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'OPEN_CLOSING_DISPUTE',
      entityType: 'ClosingReportDispute',
      entityId: dispute.id,
      after: { lineId: line.id, reportId: report.id },
    });
    await notifyClosingDisputeOpened(tx, {
      disputeId: dispute.id, reportId: report.id, organizationId: session.organizationId,
      managerId: effectiveManagerId, actorId: session.userId,
    });

    return dispute;
  });
}

import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';

const openDisputeInputSchema = z.object({
  lineId: z.string().uuid('ID da linha inválido.'),
  reason: z.string().trim().min(5, 'Descreva o motivo da contestação.').max(500),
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

  return executeTenantTransaction(session, 'closing:dispute', async (tx) => {
    const line = await tx.closingReportLine.findFirst({
      where: { id: input.lineId, organizationId: session.organizationId },
      select: { id: true, reportId: true },
    });
    if (line === null) throw new NotFoundError('Linha não encontrada.');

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

    const dispute = await tx.closingReportDispute.create({
      data: {
        reportId: report.id,
        lineId: line.id,
        organizationId: session.organizationId,
        managerId: report.managerId,
        reason: input.reason,
        openedBy: session.userId,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'OPEN_CLOSING_DISPUTE',
      entityType: 'ClosingReportDispute',
      entityId: dispute.id,
      after: { lineId: line.id, reportId: report.id },
    });

    return dispute;
  });
}

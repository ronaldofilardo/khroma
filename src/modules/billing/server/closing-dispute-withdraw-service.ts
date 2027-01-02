import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';
import { resolveClosingDisputeWithdrawn } from './billing-closing-notifications';

const withdrawInputSchema = z.object({
  disputeId: z.string().uuid('ID da contestação inválido.'),
});

/** Retira contestação aberta do integrador enquanto a janela de corte está aberta (G14). */
export async function withdrawClosingDispute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute');
  assertIntegratorScope(session);

  const parsed = withdrawInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para retirar contestação.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:dispute', async (tx) => {
    const dispute = await tx.closingReportDispute.findFirst({
      where: { id: parsed.data.disputeId, organizationId: session.organizationId },
      select: {
        id: true,
        status: true,
        managerId: true,
        lineId: true,
        reportId: true,
        report: { select: { status: true, cutoffDate: true } },
      },
    });
    if (dispute === null) throw new NotFoundError('Contestação não encontrada.');
    if (dispute.status !== 'ABERTA') {
      throw new ConflictError('Apenas contestações em aberto podem ser retiradas.');
    }

    const windowError = getContestationError({
      status: dispute.report.status,
      cutoffDate: dispute.report.cutoffDate,
      now: new Date(),
    });
    if (windowError !== null) throw new ConflictError(windowError);

    const liveOrg =
      typeof tx.organization?.findUnique === 'function'
        ? await tx.organization.findUnique({
            where: { id: session.organizationId },
            select: { managerId: true },
          })
        : null;
    const effectiveManagerId = liveOrg !== null && liveOrg !== undefined ? liveOrg.managerId : dispute.managerId;

    const deleted = await tx.closingReportDispute.deleteMany({
      where: { id: dispute.id, status: 'ABERTA' },
    });
    if (deleted.count !== 1) {
      throw new ConflictError('Apenas contestações em aberto podem ser retiradas.');
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'WITHDRAW_CLOSING_DISPUTE',
      entityType: 'ClosingReportDispute',
      entityId: dispute.id,
      before: { status: 'ABERTA', lineId: dispute.lineId, reportId: dispute.reportId },
      after: { withdrawn: true },
    });
    await resolveClosingDisputeWithdrawn(tx, {
      disputeId: dispute.id, managerId: effectiveManagerId, actorId: session.userId,
    });

    return { id: dispute.id, withdrawn: true };
  });
}

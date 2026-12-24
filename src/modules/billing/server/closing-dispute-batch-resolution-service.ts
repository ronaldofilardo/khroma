import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { syncPostEmissionHeldAmount } from './closing-dispute-held-sync';
import { notifyClosingDisputeResolved } from './billing-closing-notifications';
import { resolveEffectiveManagerFromMap } from './closing-dispute-manager-lookup';

const batchResolveSchema = z.object({
  disputeIds: z.array(z.string().uuid('ID inválido.')).min(1, 'Selecione ao menos uma contestação.').max(100),
  decision: z.enum(['CONFIRMADA', 'CANCELADA']),
  note: z.string().trim().min(5, 'Justificativa obrigatória (mínimo 5 caracteres).').max(500),
});

const BLOCKED_REPORT_STATUSES = new Set(['SUBSTITUIDO', 'CANCELADO']);

/** Resolve múltiplas contestações abertas de um integrador em transação única com auditoria por item. */
export async function resolveClosingDisputesBatch(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute:resolve');

  const parsed = batchResolveSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para resolução em lote.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const uniqueIds = [...new Set(input.disputeIds)];

  return executeTenantTransaction(session, 'closing:dispute:resolve', async (tx) => {
    const disputes = await tx.closingReportDispute.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true,
        status: true,
        managerId: true,
        organizationId: true,
        reportId: true,
        report: { select: { id: true, status: true } },
      },
    });
    if (disputes.length !== uniqueIds.length) {
      throw new ConflictError('Uma ou mais contestações não foram encontradas.');
    }

    const orgIds = [...new Set(disputes.map((entry) => entry.organizationId))];
    const orgs = await tx.organization.findMany({
      where: { id: { in: orgIds } },
      select: { id: true, managerId: true },
    });
    const managerByOrg = new Map(orgs.map((org) => [org.id, org.managerId]));
    const now = new Date();
    const affectedReports = new Map<string, string | undefined>();

    for (const dispute of disputes) {
      const effectiveManagerId = resolveEffectiveManagerFromMap(
        managerByOrg,
        dispute.organizationId,
        dispute.managerId,
      );
      const allowed =
        session.role === 'SUPORTE' ||
        (session.role === 'GESTOR' && effectiveManagerId === session.organizationId);
      if (!allowed) throw new ForbiddenError('Esta contestação pertence a outro gestor.');
      if (dispute.status !== 'ABERTA') throw new ConflictError('Todas as contestações devem estar abertas.');
      if (dispute.report && BLOCKED_REPORT_STATUSES.has(dispute.report.status)) {
        throw new ConflictError('Fechamento substituído ou cancelado não aceita resolução.');
      }

      await tx.closingReportDispute.update({
        where: { id: dispute.id },
        data: { status: input.decision, resolvedBy: session.userId, resolvedAt: now, resolutionNote: input.note },
      });
      affectedReports.set(dispute.reportId, dispute.report?.status);

      const isSupportIntervention = session.role === 'SUPORTE' && effectiveManagerId !== null;
      await recordAudit(tx, session.userId, dispute.organizationId, {
        action: 'RESOLVE_CLOSING_DISPUTE',
        entityType: 'ClosingReportDispute',
        entityId: dispute.id,
        before: { status: 'ABERTA' },
        after: {
          status: input.decision,
          batch: true,
          ...(isSupportIntervention ? { intervenedForManagerId: effectiveManagerId } : {}),
        },
      });
      await notifyClosingDisputeResolved(tx, {
        disputeId: dispute.id, organizationId: dispute.organizationId,
        managerId: effectiveManagerId, decision: input.decision, actorId: session.userId,
      });
    }

    for (const [reportId, reportStatus] of affectedReports) {
      await syncPostEmissionHeldAmount(tx, reportId, reportStatus);
    }
    return { resolvedCount: disputes.length, decision: input.decision };
  });
}

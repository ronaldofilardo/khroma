import { z } from 'zod';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { syncPostEmissionHeldAmount } from './closing-dispute-held-sync';
import { notifyClosingDisputeResolved } from './billing-closing-notifications';

const resolveDisputeInputSchema = z.object({
  disputeId: z.string().uuid('ID da contestação inválido.'),
  decision: z.enum(['CONFIRMADA', 'CANCELADA']),
  note: z.string().trim().max(500).optional(),
});

const BLOCKED_REPORT_STATUSES = new Set(['SUBSTITUIDO', 'CANCELADO']);

async function loadEffectiveManagerId(
  tx: TenantTransaction,
  organizationId: string,
  fallbackManagerId: string | null,
): Promise<string | null> {
  const liveOrg = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { managerId: true },
  });
  return liveOrg !== undefined && liveOrg !== null ? liveOrg.managerId : fallbackManagerId;
}

function assertDisputeResolvable(
  session: Session,
  dispute: { readonly status: string; readonly report?: { readonly status: string } | null },
  effectiveManagerId: string | null,
): boolean {
  const allowed =
    session.role === 'SUPORTE' ||
    (session.role === 'GESTOR' && effectiveManagerId === session.organizationId);
  if (!allowed) throw new ForbiddenError('Esta contestação pertence a outro gestor.');
  if (dispute.status !== 'ABERTA') throw new ConflictError('Contestação já resolvida.');
  if (dispute.report && BLOCKED_REPORT_STATUSES.has(dispute.report.status)) {
    throw new ConflictError('Fechamento substituído ou cancelado não aceita resolução de contestação.');
  }
  return session.role === 'SUPORTE' && effectiveManagerId !== null;
}

/** O gestor resolve contestações da carteira; o SUPORTE resolve custódia ou intervém por atraso com justificativa. */
export async function resolveClosingDispute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute:resolve');

  const parsed = resolveDisputeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para resolver contestação.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const trimmedNote = input.note?.trim() ?? '';

  return executeTenantTransaction(session, 'closing:dispute:resolve', async (tx) => {
    const dispute = await tx.closingReportDispute.findFirst({
      where: { id: input.disputeId },
      select: {
        id: true, status: true, managerId: true, organizationId: true, reportId: true,
        report: { select: { id: true, status: true } },
      },
    });
    if (dispute === null) throw new NotFoundError('Contestação não encontrada.');

    const effectiveManagerId = await loadEffectiveManagerId(tx, dispute.organizationId, dispute.managerId);
    const isSupportIntervention = assertDisputeResolvable(session, dispute, effectiveManagerId);
    if ((isSupportIntervention || input.decision === 'CANCELADA') && trimmedNote.length < 5) {
      throw new ValidationError('Informe a justificativa (mínimo 5 caracteres).', {
        note: ['Justificativa obrigatória com pelo menos 5 caracteres.'],
      });
    }

    const updated = await tx.closingReportDispute.update({
      where: { id: dispute.id },
      data: {
        status: input.decision,
        resolvedBy: session.userId,
        resolvedAt: new Date(),
        resolutionNote: trimmedNote.length > 0 ? trimmedNote : null,
      },
    });
    await syncPostEmissionHeldAmount(tx, dispute.reportId, dispute.report?.status);
    await recordAudit(tx, session.userId, dispute.organizationId, {
      action: 'RESOLVE_CLOSING_DISPUTE',
      entityType: 'ClosingReportDispute',
      entityId: dispute.id,
      before: { status: 'ABERTA' },
      after: {
        status: input.decision,
        ...(isSupportIntervention ? { intervenedForManagerId: effectiveManagerId } : {}),
      },
    });
    await notifyClosingDisputeResolved(tx, {
      disputeId: dispute.id, organizationId: dispute.organizationId,
      managerId: effectiveManagerId, decision: input.decision, actorId: session.userId,
    });
    return updated;
  });
}

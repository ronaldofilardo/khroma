import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';

const resolveDisputeInputSchema = z.object({
  disputeId: z.string().uuid('ID da contestação inválido.'),
  decision: z.enum(['CONFIRMADA', 'CANCELADA']),
  note: z.string().trim().max(500).optional(),
});

/** O gestor resolve contestações da carteira; o SUPORTE resolve custódia ou intervém por atraso com justificativa. */
export async function resolveClosingDispute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute:resolve');

  const parsed = resolveDisputeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para resolver contestação.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'closing:dispute:resolve', async (tx) => {
    const dispute = await tx.closingReportDispute.findFirst({
      where: { id: input.disputeId },
      select: { id: true, status: true, managerId: true, organizationId: true },
    });
    if (dispute === null) throw new NotFoundError('Contestação não encontrada.');

    const canResolveAsSupport = session.role === 'SUPORTE';
    const canResolveAsGestor =
      session.role === 'GESTOR' && dispute.managerId === session.organizationId;
    if (!canResolveAsSupport && !canResolveAsGestor) {
      throw new ForbiddenError('Esta contestação pertence a outro gestor.');
    }
    if (dispute.status !== 'ABERTA') throw new ConflictError('Contestação já resolvida.');

    const isSupportIntervention = session.role === 'SUPORTE' && dispute.managerId !== null;
    if (isSupportIntervention && (!input.note || input.note.trim().length === 0)) {
      throw new ValidationError('Informe a justificativa da intervenção do SUPORTE.', {
        note: ['Justificativa obrigatória para intervenção.'],
      });
    }

    const updated = await tx.closingReportDispute.update({
      where: { id: dispute.id },
      data: {
        status: input.decision,
        resolvedBy: session.userId,
        resolvedAt: new Date(),
        resolutionNote: input.note ?? null,
      },
    });

    await recordAudit(tx, session.userId, dispute.organizationId, {
      action: 'RESOLVE_CLOSING_DISPUTE',
      entityType: 'ClosingReportDispute',
      entityId: dispute.id,
      before: { status: 'ABERTA' },
      after: {
        status: input.decision,
        ...(isSupportIntervention ? { intervenedForManagerId: dispute.managerId } : {}),
      },
    });

    return updated;
  });
}

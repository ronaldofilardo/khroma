import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { delegateLeadInputSchema } from '@/modules/leads/types';
import { notifyLeadDelegated } from './lead-notification-hooks';

/** Vincula / delega um lead para um integrador da carteira do gestor. */
export async function delegateLeadToIntegrator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:delegate');
  const input = delegateLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:delegate', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, name: true, kind: true, managerId: true, deletedAt: true },
    });
    if (!integrator || integrator.deletedAt || integrator.kind !== 'PARCEIRA') {
      throw new ValidationError('Integrador de destino não encontrado, inativo ou inválido.');
    }

    // Se não for SUPORTE, valida se o gestor é o responsável direto pelo integrador
    // e se o lead está atribuído à carteira do gestor
    if (session.role !== 'SUPORTE') {
      if (integrator.managerId !== session.organizationId) {
        throw new ForbiddenError('O integrador selecionado não pertence à sua carteira.');
      }

      const isDirectlyWithGestor = lead.assignedOrgId === session.organizationId;
      let isWithSubordinate = false;
      if (!isDirectlyWithGestor && lead.assignedOrgId) {
        const currentOrg = await tx.organization.findUnique({
          where: { id: lead.assignedOrgId },
          select: { managerId: true },
        });
        isWithSubordinate = currentOrg?.managerId === session.organizationId;
      }

      if (!isDirectlyWithGestor && !isWithSubordinate) {
        throw new ForbiddenError('Acesso não autorizado para delegar este lead.');
      }
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
      data: {
        assignedOrgId: integrator.id,
        assignedAt: new Date(),
        status: lead.status === 'NEW' || lead.status === 'UNROUTED' ? 'ASSIGNED' : lead.status,
        events: {
          create: {
            action: 'DELEGATED_TO_INTEGRATOR',
            actorId: session.userId,
            details: {
              previousAssignedOrgId: lead.assignedOrgId,
              newAssignedOrgId: integrator.id,
              integratorName: integrator.name,
              notes: input.notes ?? null,
            },
          },
        },
      },
    });

    await notifyLeadDelegated(tx, {
      leadId: updated.id, leadName: lead.name, previousOrgId: lead.assignedOrgId,
      integratorOrgId: integrator.id, actorId: session.userId,
    });
    return {
      leadId: updated.id,
      assignedOrgId: updated.assignedOrgId,
      integratorName: integrator.name,
    };
  });
}

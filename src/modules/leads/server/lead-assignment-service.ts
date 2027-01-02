import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { assignLeadInputSchema, updateLeadStatusInputSchema } from '@/modules/leads/types';
import { notifyLeadAssigned, resolveLeadNotifications } from './lead-notification-hooks';

const TERMINAL_LEAD_STATUSES = new Set(['CONVERTED', 'DISCARDED', 'DUPLICATE']);

/**
 * Atribui ou reatribui manualmente um lead a uma organização parceira (exclusivo SUPORTE).
 */
export async function assignLead(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:assign');
  const input = assignLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:assign', async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id: input.leadId } });
    if (!lead) throw new NotFoundError('Lead não encontrado.');
    if (TERMINAL_LEAD_STATUSES.has(lead.status)) {
      throw new ConflictError('Leads encerrados ou duplicados não podem ser reatribuídos.');
    }

    const partner = await tx.organization.findUnique({
      where: { id: input.assignedOrgId },
      select: {
        id: true, name: true, kind: true, deletedAt: true,
        users: { where: { role: 'GESTOR', deletedAt: null }, select: { id: true }, take: 1 },
      },
    });
    if (!partner || partner.deletedAt !== null || partner.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização de destino inválida ou não é parceira.');
    }

    const transitioned = await tx.lead.updateMany({
      where: { id: input.leadId, status: { notIn: ['CONVERTED', 'DISCARDED', 'DUPLICATE'] } },
      data: {
        status: 'ASSIGNED',
        assignedOrgId: partner.id,
        assignedAt: new Date(),
      },
    });
    if (transitioned.count !== 1) {
      throw new ConflictError('Leads encerrados ou duplicados não podem ser reatribuídos.');
    }
    await tx.leadEvent?.create?.({
      data: {
        leadId: input.leadId,
        action: 'MANUALLY_ASSIGNED',
        actorId: session.userId,
        details: {
          previousAssignedOrgId: lead.assignedOrgId,
          newAssignedOrgId: partner.id,
          partnerName: partner.name,
          reason: input.reason ?? null,
        },
      },
    });
    const updated = { id: input.leadId, assignedOrgId: partner.id };

    await notifyLeadAssigned(tx, {
      leadId: updated.id, leadName: lead.name, previousOrgId: lead.assignedOrgId,
      targetOrgId: partner.id, isGestorTarget: (partner.users?.length ?? 0) > 0, actorId: session.userId,
    });
    return { leadId: updated.id, assignedOrgId: updated.assignedOrgId };
  });
}

/** Atualiza o status do lead (marcar como CONVERTED ou DISCARDED). */
export async function updateLeadStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:convert');
  const input = updateLeadStatusInputSchema.parse(rawInput);
  if (session.role === 'GESTOR' && input.status === 'CONVERTED') {
    throw new ForbiddenError('Gestor não pode converter leads em cliente final; delegue a um integrador.');
  }

  return executeTenantTransaction(session, 'lead:convert', async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id: input.leadId } });
    if (!lead) throw new NotFoundError('Lead não encontrado.');
    if (TERMINAL_LEAD_STATUSES.has(lead.status)) {
      throw new ConflictError('Este lead já está encerrado.');
    }
    if (session.role !== 'SUPORTE' && lead.assignedOrgId !== session.organizationId) {
      throw new ForbiddenError('Acesso não autorizado a este lead.');
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId, status: lead.status },
      data: {
        status: input.status,
        events: {
          create: {
            action: `STATUS_CHANGED_TO_${input.status}`,
            actorId: session.userId,
            details: { details: input.details ?? null },
          },
        },
      },
    });

    await resolveLeadNotifications(tx, { leadId: updated.id, assignedOrgId: lead.assignedOrgId, actorId: session.userId });
    return { leadId: updated.id, status: updated.status };
  });
}

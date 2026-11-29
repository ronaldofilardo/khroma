import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import {
  assignLeadInputSchema,
  updateLeadStatusInputSchema,
} from '@/modules/leads/types';

/**
 * Atribui ou reatribui manualmente um lead a uma organização parceira (exclusivo SUPORTE).
 */
export async function assignLead(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:assign');
  const input = assignLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:assign', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    const partner = await tx.organization.findUnique({
      where: { id: input.assignedOrgId },
      select: { id: true, name: true, kind: true },
    });
    if (!partner || partner.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização de destino inválida ou não é parceira.');
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
      data: {
        status: 'ASSIGNED',
        assignedOrgId: partner.id,
        assignedAt: new Date(),
        events: {
          create: {
            action: 'MANUALLY_ASSIGNED',
            actorId: session.userId,
            details: {
              previousAssignedOrgId: lead.assignedOrgId,
              newAssignedOrgId: partner.id,
              partnerName: partner.name,
              reason: input.reason ?? null,
            },
          },
        },
      },
    });

    return { leadId: updated.id, assignedOrgId: updated.assignedOrgId };
  });
}

/** Atualiza o status do lead (marcar como CONVERTED ou DISCARDED). */
export async function updateLeadStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:convert');
  const input = updateLeadStatusInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:convert', async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
    });
    if (!lead) {
      throw new NotFoundError('Lead não encontrado.');
    }

    // Se não for SUPORTE, valida se o lead está atribuído à organização do usuário
    if (session.role !== 'SUPORTE' && lead.assignedOrgId !== session.organizationId) {
      throw new ValidationError('Acesso não autorizado a este lead.');
    }

    const updated = await tx.lead.update({
      where: { id: input.leadId },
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

    return { leadId: updated.id, status: updated.status };
  });
}

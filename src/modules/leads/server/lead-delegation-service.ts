import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { delegateLeadInputSchema } from '@/modules/leads/types';
import { notifyLeadDelegated } from './lead-notification-hooks';

const TERMINAL_LEAD_STATUSES = new Set(['CONVERTED', 'DISCARDED', 'DUPLICATE']);

async function assertGestorCanDelegateLead(
  tx: TenantTransaction,
  session: Session,
  lead: { readonly status: string; readonly assignedOrgId: string | null; readonly ddd: string | null },
  integratorManagerId: string | null,
): Promise<void> {
  if (TERMINAL_LEAD_STATUSES.has(lead.status)) {
    throw new ConflictError('Leads encerrados ou duplicados não podem ser delegados.');
  }
  if (session.role === 'SUPORTE') return;
  if (integratorManagerId !== session.organizationId) {
    throw new ForbiddenError('O integrador selecionado não pertence à sua carteira.');
  }
  if (lead.assignedOrgId === session.organizationId) return;
  if (lead.status === 'UNROUTED' && lead.ddd !== null) {
    const route = await tx.dddRoute.findFirst({
      where: { ddd: lead.ddd, responsibleOrgId: session.organizationId, active: true },
      select: { id: true },
    });
    if (route !== null) return;
  }
  if (lead.assignedOrgId) {
    const currentOrg = await tx.organization.findUnique({
      where: { id: lead.assignedOrgId },
      select: { managerId: true },
    });
    if (currentOrg?.managerId === session.organizationId) return;
  }
  throw new ForbiddenError('Acesso não autorizado para delegar este lead.');
}

/** Vincula / delega um lead para um integrador da carteira do gestor. */
export async function delegateLeadToIntegrator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'lead:delegate');
  const input = delegateLeadInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'lead:delegate', async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id: input.leadId } });
    if (!lead) throw new NotFoundError('Lead não encontrado.');

    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, name: true, kind: true, managerId: true, deletedAt: true },
    });
    if (!integrator || integrator.deletedAt || integrator.kind !== 'PARCEIRA') {
      throw new ValidationError('Integrador de destino não encontrado, inativo ou inválido.');
    }

    await assertGestorCanDelegateLead(tx, session, lead, integrator.managerId);

    const nextStatus = lead.status === 'NEW' || lead.status === 'UNROUTED' ? 'ASSIGNED' : lead.status;
    const transitioned = await tx.lead.updateMany({
      where: { id: input.leadId, status: { notIn: ['CONVERTED', 'DISCARDED', 'DUPLICATE'] } },
      data: {
        assignedOrgId: integrator.id,
        assignedAt: new Date(),
        status: nextStatus,
      },
    });
    if (transitioned.count !== 1) {
      throw new ConflictError('Leads encerrados ou duplicados não podem ser delegados.');
    }
    await tx.leadEvent?.create?.({
      data: {
        leadId: input.leadId,
        action: 'DELEGATED_TO_INTEGRATOR',
        actorId: session.userId,
        details: {
          previousAssignedOrgId: lead.assignedOrgId,
          newAssignedOrgId: integrator.id,
          integratorName: integrator.name,
          notes: input.notes ?? null,
        },
      },
    });
    const updated = { id: input.leadId, assignedOrgId: integrator.id };

    await notifyLeadDelegated(tx, {
      leadId: updated.id, leadName: lead.name, previousOrgId: lead.assignedOrgId,
      integratorOrgId: integrator.id, actorId: session.userId,
    });
    return { leadId: updated.id, assignedOrgId: updated.assignedOrgId, integratorName: integrator.name };
  });
}

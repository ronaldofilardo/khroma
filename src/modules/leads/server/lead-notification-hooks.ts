import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function notifyLeadIngested(
  tx: TenantTransaction,
  params: {
    readonly leadId: string;
    readonly leadName: string;
    readonly ddd: string | null;
    readonly status: string;
    readonly assignedOrgId: string | null;
    readonly responsibleType?: string | null;
  },
): Promise<void> {
  if (params.status === 'UNROUTED') {
    await emitNotificationInTx(tx, {
      targetOrganizationId: null, type: 'LEAD_UNROUTED',
      title: `Lead sem parceiro (${params.ddd ? `DDD ${params.ddd}` : 'sem DDD'})`,
      body: `${params.leadName} aguarda atribuição manual.`,
      href: '/painel/leads', entityType: 'Lead', entityId: params.leadId,
      dedupeKey: `lead:unrouted:${params.leadId}`, actorId: null,
    });
    return;
  }

  if (params.status !== 'ASSIGNED' || !params.assignedOrgId) return;
  const isIntegrator = params.responsibleType === 'INTEGRADOR';
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.assignedOrgId,
    type: isIntegrator ? 'LEAD_ASSIGNED_INTEGRATOR' : 'LEAD_ASSIGNED_GESTOR',
    title: `Novo lead recebido — ${params.leadName}`,
    body: isIntegrator ? 'Faça contato e atualize o status do lead.' : 'Trate ou delegue o lead para um integrador.',
    href: '/painel/meus-leads', entityType: 'Lead', entityId: params.leadId,
    dedupeKey: `lead:assigned:${params.leadId}`, actorId: null,
  });
}

export async function notifyLeadAssigned(
  tx: TenantTransaction,
  params: {
    readonly leadId: string;
    readonly leadName: string;
    readonly previousOrgId: string | null;
    readonly targetOrgId: string;
    readonly isGestorTarget: boolean;
    readonly actorId: string;
  },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `lead:unrouted:${params.leadId}`, resolvedBy: params.actorId });
  if (params.previousOrgId && params.previousOrgId !== params.targetOrgId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.previousOrgId, dedupeKey: `lead:assigned:${params.leadId}`, resolvedBy: params.actorId });
  }
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.targetOrgId,
    type: params.isGestorTarget ? 'LEAD_ASSIGNED_GESTOR' : 'LEAD_ASSIGNED_INTEGRATOR',
    title: `Lead atribuído — ${params.leadName}`,
    body: params.isGestorTarget ? 'Trate ou delegue o lead para um integrador.' : 'Faça contato e atualize o status do lead.',
    href: '/painel/meus-leads', entityType: 'Lead', entityId: params.leadId,
    dedupeKey: `lead:assigned:${params.leadId}`, actorId: params.actorId,
  });
}

export async function notifyLeadDelegated(
  tx: TenantTransaction,
  params: {
    readonly leadId: string;
    readonly leadName: string;
    readonly previousOrgId: string | null;
    readonly integratorOrgId: string;
    readonly actorId: string;
  },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `lead:unrouted:${params.leadId}`, resolvedBy: params.actorId });
  if (params.previousOrgId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.previousOrgId, dedupeKey: `lead:assigned:${params.leadId}`, resolvedBy: params.actorId });
  }
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.integratorOrgId, type: 'LEAD_ASSIGNED_INTEGRATOR',
    title: `Lead delegado — ${params.leadName}`,
    body: 'Faça contato e atualize o status do lead.',
    href: '/painel/meus-leads', entityType: 'Lead', entityId: params.leadId,
    dedupeKey: `lead:assigned:${params.leadId}`, actorId: params.actorId,
  });
}

export async function resolveLeadNotifications(
  tx: TenantTransaction,
  params: { readonly leadId: string; readonly assignedOrgId: string | null; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `lead:unrouted:${params.leadId}`, resolvedBy: params.actorId });
  if (params.assignedOrgId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.assignedOrgId, dedupeKey: `lead:assigned:${params.leadId}`, resolvedBy: params.actorId });
  }
}

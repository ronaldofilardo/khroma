import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function notifyPortfolioLinkChanged(
  tx: TenantTransaction,
  params: {
    readonly targetOrgId: string;
    readonly title: string;
    readonly body: string;
    readonly entityId: string;
    readonly dedupeKey: string;
    readonly groupCount?: number;
    readonly actorId: string;
  },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.targetOrgId,
    type: 'PORTFOLIO_LINK_CHANGED',
    title: params.title,
    body: params.body,
    href: '/painel/integradores',
    entityType: 'Organization',
    entityId: params.entityId,
    dedupeKey: params.dedupeKey,
    groupCount: params.groupCount,
    actorId: params.actorId,
  });
}

export async function notifyAccountStatusChanged(
  tx: TenantTransaction,
  params: {
    readonly targetOrgId: string;
    readonly title: string;
    readonly body: string;
    readonly entityId: string;
    readonly dedupeKey: string;
    readonly actorId: string;
  },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.targetOrgId,
    type: 'ACCOUNT_STATUS_CHANGED',
    title: params.title,
    body: params.body,
    href: '/painel',
    entityType: 'Organization',
    entityId: params.entityId,
    dedupeKey: params.dedupeKey,
    actorId: params.actorId,
  });
}

export async function resolveLegalAcceptanceNotification(
  tx: TenantTransaction,
  params: { readonly organizationId: string; readonly userId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, {
    targetOrganizationId: params.organizationId,
    dedupeKey: `compliance:acceptance:${params.userId}`,
    resolvedBy: params.userId,
  });
}

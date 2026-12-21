import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function resolveLocationNotificationsOnCheckin(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly kind: 'REGISTER' | 'VALIDATE';
    readonly actorId: string;
  },
): Promise<void> {
  if (params.kind === 'REGISTER') {
    await resolveNotificationsInTx(tx, {
      targetOrganizationId: params.organizationId,
      dedupeKey: `location:pending:${params.consumerAccountId}`,
      resolvedBy: params.actorId,
    });
    await resolveNotificationsInTx(tx, {
      targetOrganizationId: null,
      dedupeKey: `location:sla-expired:${params.consumerAccountId}`,
      resolvedBy: params.actorId,
    });
    return;
  }

  await resolveNotificationsInTx(tx, {
    targetOrganizationId: params.organizationId,
    dedupeKey: `location:validate:${params.consumerAccountId}`,
    resolvedBy: params.actorId,
  });
}

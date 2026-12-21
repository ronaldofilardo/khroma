import type { TenantTransaction } from '@/server/tenant-transaction';
import { isSlaExpired } from '../domain/notification-deadline-rules';
import { emitNotificationInTx } from './notification-emitter';

const DEFAULT_PENDING_LOCATION_SLA_HOURS = 48;

/** Verifica equipamentos em AGUARDANDO_LOCALIZACAO com SLA vencido (48h padrão). */
export async function syncSuporteDeadlinesInTx(tx: TenantTransaction, now: Date): Promise<number> {
  const policy = await tx.geolocationPolicyConfig.findFirst({
    select: { pendingLocationSlaHours: true },
  });
  const slaHours = policy?.pendingLocationSlaHours ?? DEFAULT_PENDING_LOCATION_SLA_HOURS;

  const pendingRecords = await tx.contractItem.findMany({
    where: {
      activationStatus: 'AGUARDANDO_LOCALIZACAO',
      deletedAt: null,
      paymentConfirmedAt: { not: null },
    },
    select: { consumerAccountId: true, paymentConfirmedAt: true },
    take: 200,
  });

  const expiredByAccount = new Map<string, number>();
  for (const record of pendingRecords) {
    if (!record.paymentConfirmedAt || !isSlaExpired(record.paymentConfirmedAt, now, slaHours)) continue;
    expiredByAccount.set(record.consumerAccountId, (expiredByAccount.get(record.consumerAccountId) ?? 0) + 1);
  }

  let syncedCount = 0;
  for (const [consumerAccountId, count] of expiredByAccount) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: null,
      type: 'LOCATION_SLA_EXPIRED',
      title: `SLA de localização vencido (${count})`,
      body: `${count} equipamento(s) aguardam localização há mais de ${slaHours}h após confirmação.`,
      href: '/painel/faturamento',
      entityType: 'ConsumerAccount',
      entityId: consumerAccountId,
      dedupeKey: `location:sla-expired:${consumerAccountId}`,
      groupCount: count,
      actorId: null,
    });
    syncedCount += 1;
  }
  return syncedCount;
}

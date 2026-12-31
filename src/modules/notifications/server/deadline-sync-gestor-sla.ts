import type { TenantTransaction } from '@/server/tenant-transaction';
import { isSlaExpired } from '../domain/notification-deadline-rules';
import { emitNotificationInTx } from './notification-emitter';

export async function syncGestorLocationSlaAlerts(
  tx: TenantTransaction,
  gestorOrgId: string,
  pendingItems: readonly { readonly organizationId: string; readonly paymentConfirmedAt: Date | null }[],
  orgNames: ReadonlyMap<string, string>,
  slaHours: number,
  now: Date,
): Promise<number> {
  const expiredByOrg = new Map<string, number>();
  for (const rec of pendingItems) {
    if (!rec.paymentConfirmedAt || !isSlaExpired(rec.paymentConfirmedAt, now, slaHours)) continue;
    expiredByOrg.set(rec.organizationId, (expiredByOrg.get(rec.organizationId) ?? 0) + 1);
  }
  let count = 0;
  for (const [orgId, expiredCount] of expiredByOrg) {
    const name = orgNames.get(orgId) ?? 'Integrador';
    await emitNotificationInTx(tx, {
      targetOrganizationId: gestorOrgId,
      type: 'GESTOR_LOCATION_SLA_ALERT',
      title: `SLA de localização vencido — ${name} (${expiredCount})`,
      body: `${expiredCount} equipamento(s) aguardam localização há mais de ${slaHours}h.`,
      href: `/painel/gestores/integrador/${orgId}?aba=equipamentos`,
      entityType: 'Organization',
      entityId: orgId,
      dedupeKey: `gestor:location-sla:${orgId}`,
      groupCount: expiredCount,
      actorId: null,
    });
    count += 1;
  }
  return count;
}

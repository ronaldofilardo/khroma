import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx } from './notification-emitter';

/** Verifica locais de instalação vencidos para validação presencial pela equipe. */
export async function syncFuncionarioDeadlinesInTx(
  tx: TenantTransaction,
  organizationId: string,
  now: Date,
): Promise<number> {
  const expiredLocations = await tx.installationLocation.findMany({
    where: { organizationId, deletedAt: null, expiresAt: { lte: now } },
    select: { consumerAccountId: true },
    take: 100,
  });

  const grouped = new Map<string, number>();
  for (const location of expiredLocations) {
    grouped.set(location.consumerAccountId, (grouped.get(location.consumerAccountId) ?? 0) + 1);
  }

  let syncedCount = 0;
  for (const [consumerAccountId, count] of grouped) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: organizationId,
      type: 'LOCATION_VALIDATION_DUE',
      title: `${count} local(is) aguardando validação`,
      body: 'Valide presencialmente os locais com prazo vencido.',
      href: `/painel/consumidores/${consumerAccountId}`,
      entityType: 'ConsumerAccount',
      entityId: consumerAccountId,
      dedupeKey: `location:validate:${consumerAccountId}`,
      groupCount: count,
      actorId: null,
    });
    syncedCount += 1;
  }
  return syncedCount;
}

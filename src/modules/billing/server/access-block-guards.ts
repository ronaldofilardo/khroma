import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitXeqmateSignalsForScope } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { syncContractItemsToActive, syncContractItemsToBlocked } from './access-block-activation-sync';
import { notifyAccessBlockChanged } from './billing-asaas-notifications';

/**
 * Serializa abertura/fechamento de bloqueios por (org, escopo, conta) dentro da
 * transação corrente, evitando linhas abertas duplicadas em concorrência.
 */
export async function lockAccessBlockScope(
  tx: TenantTransaction,
  organizationId: string,
  scope: 'CONTA' | 'INTEGRADOR',
  consumerAccountId: string | null,
): Promise<void> {
  if (typeof tx.$queryRaw !== 'function') return;
  const lockKey = `access_block:${organizationId}:${scope}:${consumerAccountId ?? 'ORG'}`;
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
}

async function hasOpenIntegratorBlock(
  tx: TenantTransaction,
  organizationId: string,
): Promise<boolean> {
  if (typeof tx.accessBlock?.findFirst !== 'function') return false;
  const activeBlock = await tx.accessBlock.findFirst({
    where: { organizationId, scope: 'INTEGRADOR', endedAt: null },
    select: { id: true },
  });
  return activeBlock !== null;
}

export async function syncIntegratorAccountsToBlocked(
  tx: TenantTransaction,
  organizationId: string,
  reason: string,
): Promise<void> {
  if (typeof tx.contractItem?.findMany !== 'function') return;
  const rows = await tx.contractItem.findMany({
    where: { organizationId, activationStatus: 'ATIVO', deletedAt: null },
    select: { consumerAccountId: true },
  });
  const accountIds = [...new Set((Array.isArray(rows) ? rows : []).map((row) => row.consumerAccountId))];
  for (const consumerAccountId of accountIds) {
    await syncContractItemsToBlocked(tx, organizationId, consumerAccountId, reason);
  }
}

async function syncUnblockedIntegratorAccountsToActive(
  tx: TenantTransaction,
  organizationId: string,
  reason: string,
): Promise<string[]> {
  if (typeof tx.contractItem?.findMany !== 'function') return [];
  const openAccountBlocks = await tx.accessBlock.findMany({
    where: { organizationId, scope: 'CONTA', endedAt: null, consumerAccountId: { not: null } },
    select: { consumerAccountId: true },
  });
  const blockedAccountIds = new Set(
    (Array.isArray(openAccountBlocks) ? openAccountBlocks : [])
      .map((entry) => entry.consumerAccountId)
      .filter((id): id is string => Boolean(id)),
  );
  const rows = await tx.contractItem.findMany({
    where: { organizationId, activationStatus: 'BLOQUEADO', paymentConfirmedAt: { not: null }, deletedAt: null },
    select: { consumerAccountId: true },
  });
  const accountIds = [...new Set((Array.isArray(rows) ? rows : []).map((row) => row.consumerAccountId))]
    .filter((id) => !blockedAccountIds.has(id));
  for (const consumerAccountId of accountIds) {
    await syncContractItemsToActive(tx, organizationId, consumerAccountId, reason);
  }
  return accountIds;
}

export async function finalizeReleasedScope(
  tx: TenantTransaction,
  organizationId: string,
  input: { readonly scope: 'CONTA' | 'INTEGRADOR'; readonly consumerAccountId: string | null; readonly reason: string },
): Promise<void> {
  if (input.scope === 'CONTA' && input.consumerAccountId !== null) {
    if (await hasOpenIntegratorBlock(tx, organizationId)) return;
    await syncContractItemsToActive(tx, organizationId, input.consumerAccountId, input.reason);
    await emitXeqmateSignalsForScope(tx, {
      organizationId, consumerAccountId: input.consumerAccountId, trigger: 'ACCESS_RELEASED',
      authorized: true, status: 'ACTIVE', reason: input.reason,
    });
  } else {
    const releasedIds = await syncUnblockedIntegratorAccountsToActive(tx, organizationId, input.reason);
    for (const accountId of releasedIds) {
      await emitXeqmateSignalsForScope(tx, {
        organizationId, consumerAccountId: accountId, trigger: 'ACCESS_RELEASED',
        authorized: true, status: 'ACTIVE', reason: input.reason,
      });
    }
  }
  await notifyAccessBlockChanged(tx, {
    organizationId, scope: input.scope, consumerAccountId: input.consumerAccountId, blocked: false,
  });
}

import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  resolveXeqmateAccountSignal,
  type XeqmateAccountSignalSummary,
} from '../domain/xeqmate-account-status-rules';
import { indexAccountPulses, type OutboxPulseRow } from './xeqmate-pulse-indexer';

type AccountSignalTarget = {
  readonly id: string;
  readonly organizationId: string;
  readonly activeLicenseCount: number;
};

type RawOutboxRow = {
  readonly event_type: string;
  readonly payload: unknown;
  readonly created_at: Date;
};

function buildBlockedSets(
  blocks: readonly { readonly organizationId: string; readonly scope: string; readonly consumerAccountId: string | null }[],
) {
  const blockedOrgs = new Set<string>();
  const blockedAccounts = new Set<string>();
  for (const block of blocks) {
    if (block.scope === 'INTEGRADOR') blockedOrgs.add(block.organizationId);
    if (block.scope === 'CONTA' && block.consumerAccountId) blockedAccounts.add(block.consumerAccountId);
  }
  return { blockedOrgs, blockedAccounts };
}

async function fetchAccountOutboxEvents(
  tx: TenantTransaction,
  accountIds: readonly string[],
): Promise<readonly OutboxPulseRow[]> {
  if (typeof tx.$queryRaw === 'function') {
    const rows = await tx.$queryRaw<RawOutboxRow[]>`
      SELECT "event_type", "payload", "created_at"
      FROM "outbox_events"
      WHERE "target_system" = 'XEQMATE'
        AND "payload"->'target'->>'consumerAccountId' = ANY(${accountIds}::text[])
      ORDER BY "created_at" DESC, "id" DESC
    `;
    return rows.map((row) => ({ eventType: row.event_type, payload: row.payload, createdAt: row.created_at }));
  }
  if (tx.outboxEvent && typeof tx.outboxEvent.findMany === 'function') {
    const found = await tx.outboxEvent.findMany({
      where: { targetSystem: 'XEQMATE' },
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { eventType: true, payload: true, createdAt: true },
    });
    return Array.isArray(found) ? found : [];
  }
  return [];
}

export async function loadXeqmateSignalsByAccounts(
  tx: TenantTransaction,
  accounts: readonly AccountSignalTarget[],
): Promise<Map<string, XeqmateAccountSignalSummary>> {
  const result = new Map<string, XeqmateAccountSignalSummary>();
  if (accounts.length === 0) return result;

  const orgIds = [...new Set(accounts.map((acc) => acc.organizationId))];
  const accountIdList = accounts.map((acc) => acc.id);
  const accountIdSet = new Set(accountIdList);

  const [blocks, events] = await Promise.all([
    tx.accessBlock && typeof tx.accessBlock.findMany === 'function'
      ? tx.accessBlock.findMany({
          where: { organizationId: { in: orgIds }, endedAt: null },
          select: { organizationId: true, scope: true, consumerAccountId: true },
        })
      : Promise.resolve([]),
    fetchAccountOutboxEvents(tx, accountIdList),
  ]);

  const { blockedOrgs, blockedAccounts } = buildBlockedSets(Array.isArray(blocks) ? blocks : []);
  const pulseMap = indexAccountPulses(events, accountIdSet);

  for (const acc of accounts) {
    const pulse = pulseMap.get(acc.id);
    const hasOpenBlock = blockedOrgs.has(acc.organizationId) || blockedAccounts.has(acc.id);
    result.set(
      acc.id,
      resolveXeqmateAccountSignal({
        activeLicenseCount: acc.activeLicenseCount,
        hasOpenBlock,
        latestEventType: pulse ? pulse.latestEventType : null,
        latestPulseAt: pulse ? pulse.latestPulseAt : null,
        latestTrigger: pulse ? pulse.latestTrigger : null,
        hasProcessorReleaseSinceLastRevoke: pulse ? pulse.hasProcessorReleaseSinceLastRevoke : false,
        hasFinancialOkSinceLastRevoke: pulse ? pulse.hasFinancialOkSinceLastRevoke : false,
      }),
    );
  }
  return result;
}

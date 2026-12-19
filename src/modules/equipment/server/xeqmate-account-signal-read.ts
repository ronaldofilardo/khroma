import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  resolveXeqmateAccountSignal,
  type XeqmateAccountSignalSummary,
} from '../domain/xeqmate-account-status-rules';

export type AccountSignalTarget = {
  readonly id: string;
  readonly organizationId: string;
  readonly activeLicenseCount: number;
};

type LatestPulse = {
  readonly eventType: string;
  readonly createdAt: string;
  readonly trigger: string | null;
};

function readConsumerAccountId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const target = (payload as { target?: unknown }).target;
  if (!target || typeof target !== 'object') return null;
  const accountId = (target as { consumerAccountId?: unknown }).consumerAccountId;
  return typeof accountId === 'string' && accountId.length > 0 ? accountId : null;
}

function readTrigger(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const trigger = (payload as { trigger?: unknown }).trigger;
  return typeof trigger === 'string' ? trigger : null;
}

function indexLatestPulses(
  events: readonly { readonly eventType: string; readonly payload: unknown; readonly createdAt: Date }[],
  accountIds: ReadonlySet<string>,
): Map<string, LatestPulse> {
  const pulseMap = new Map<string, LatestPulse>();
  for (const evt of events) {
    const accountId = readConsumerAccountId(evt.payload);
    if (!accountId || !accountIds.has(accountId) || pulseMap.has(accountId)) continue;
    pulseMap.set(accountId, {
      eventType: evt.eventType,
      createdAt: evt.createdAt.toISOString(),
      trigger: readTrigger(evt.payload),
    });
  }
  return pulseMap;
}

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

export async function loadXeqmateSignalsByAccounts(
  tx: TenantTransaction,
  accounts: readonly AccountSignalTarget[],
): Promise<Map<string, XeqmateAccountSignalSummary>> {
  const result = new Map<string, XeqmateAccountSignalSummary>();
  if (accounts.length === 0) return result;

  const orgIds = [...new Set(accounts.map((acc) => acc.organizationId))];
  const accountIds = new Set(accounts.map((acc) => acc.id));

  const [blocks, events] = await Promise.all([
    tx.accessBlock && typeof tx.accessBlock.findMany === 'function'
      ? tx.accessBlock.findMany({
          where: { organizationId: { in: orgIds }, endedAt: null },
          select: { organizationId: true, scope: true, consumerAccountId: true },
        })
      : Promise.resolve([]),
    tx.outboxEvent && typeof tx.outboxEvent.findMany === 'function'
      ? tx.outboxEvent.findMany({
          where: { targetSystem: 'XEQMATE' },
          orderBy: { createdAt: 'desc' },
          take: 500,
          select: { eventType: true, payload: true, createdAt: true },
        })
      : Promise.resolve([]),
  ]);

  const { blockedOrgs, blockedAccounts } = buildBlockedSets(Array.isArray(blocks) ? blocks : []);
  const pulseMap = indexLatestPulses(Array.isArray(events) ? events : [], accountIds);

  for (const acc of accounts) {
    const pulse = pulseMap.get(acc.id);
    const hasOpenBlock = blockedOrgs.has(acc.organizationId) || blockedAccounts.has(acc.id);
    result.set(
      acc.id,
      resolveXeqmateAccountSignal({
        activeLicenseCount: acc.activeLicenseCount,
        hasOpenBlock,
        latestEventType: pulse ? pulse.eventType : null,
        latestPulseAt: pulse ? pulse.createdAt : null,
        latestTrigger: pulse ? pulse.trigger : null,
      }),
    );
  }
  return result;
}

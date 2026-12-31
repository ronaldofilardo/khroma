import {
  FINANCIAL_OK_TRIGGERS,
  ITEM_ONLY_REVOKE_TRIGGERS,
  SIGNAL_RELEASE_TRIGGERS,
} from '../domain/xeqmate-account-status-rules';

export type OutboxPulseRow = {
  readonly eventType: string;
  readonly payload: unknown;
  readonly createdAt: Date;
};

export type IndexedAccountPulse = {
  readonly latestEventType: string;
  readonly latestPulseAt: string;
  readonly latestTrigger: string | null;
  readonly hasProcessorReleaseSinceLastRevoke: boolean;
  readonly hasFinancialOkSinceLastRevoke: boolean;
};

type MutablePulseState = {
  latestEventType: string;
  latestPulseAt: string;
  latestTrigger: string | null;
  sawRevoke: boolean;
  hasRelease: boolean;
  hasFinancialOk: boolean;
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

function isItemOnlyRevoke(eventType: string, trigger: string | null): boolean {
  return eventType === 'LICENSE_REVOKED' && trigger !== null && ITEM_ONLY_REVOKE_TRIGGERS.has(trigger);
}

export function indexAccountPulses(
  events: readonly OutboxPulseRow[],
  accountIds: ReadonlySet<string>,
): Map<string, IndexedAccountPulse> {
  const states = new Map<string, MutablePulseState>();

  for (const evt of events) {
    const accountId = readConsumerAccountId(evt.payload);
    if (!accountId || !accountIds.has(accountId)) continue;

    const trigger = readTrigger(evt.payload);
    if (isItemOnlyRevoke(evt.eventType, trigger)) continue;

    let state = states.get(accountId);
    if (!state) {
      state = {
        latestEventType: evt.eventType,
        latestPulseAt: evt.createdAt.toISOString(),
        latestTrigger: trigger,
        sawRevoke: false,
        hasRelease: false,
        hasFinancialOk: false,
      };
      states.set(accountId, state);
    }
    if (state.sawRevoke) continue;

    if (evt.eventType === 'LICENSE_REVOKED') {
      state.sawRevoke = true;
      continue;
    }
    if (evt.eventType === 'LICENSE_GRANTED' && trigger !== null) {
      if (SIGNAL_RELEASE_TRIGGERS.has(trigger)) state.hasRelease = true;
      if (FINANCIAL_OK_TRIGGERS.has(trigger)) state.hasFinancialOk = true;
    }
  }

  const result = new Map<string, IndexedAccountPulse>();
  for (const [accountId, state] of states) {
    result.set(accountId, {
      latestEventType: state.latestEventType,
      latestPulseAt: state.latestPulseAt,
      latestTrigger: state.latestTrigger,
      hasProcessorReleaseSinceLastRevoke: state.hasRelease,
      hasFinancialOkSinceLastRevoke: state.hasFinancialOk,
    });
  }
  return result;
}

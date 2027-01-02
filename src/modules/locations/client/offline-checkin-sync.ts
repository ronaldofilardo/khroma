import { isOfflineCheckinExpired } from '../domain/checkin-validation-rules';
import type { RecordLocationCheckinInput } from '../location-schemas';
import {
  listOfflineCheckins,
  markOfflineCheckinError,
  removeOfflineCheckin,
} from './offline-checkin-queue';
import type { OfflineQueueStore, OfflineSyncResult } from './offline-checkin-types';

const DEFAULT_STORE: OfflineQueueStore = {
  list: listOfflineCheckins,
  remove: removeOfflineCheckin,
  markError: markOfflineCheckinError,
};

let syncInFlight: Promise<OfflineSyncResult> | null = null;

async function runSyncLoop(params: {
  readonly maxHours: number;
  readonly submit: (payload: RecordLocationCheckinInput) => Promise<{ readonly ok: boolean; readonly error?: string }>;
  readonly store: OfflineQueueStore;
  readonly now: Date;
}): Promise<OfflineSyncResult> {
  const entries = await params.store.list();
  let syncedCount = 0;
  let expiredCount = 0;
  let failedCount = 0;

  for (const entry of entries) {
    if (isOfflineCheckinExpired(new Date(entry.capturedAt), params.now, params.maxHours)) {
      await params.store.remove(entry.queueId);
      expiredCount += 1;
      continue;
    }

    try {
      const outcome = await params.submit({
        ...entry.payload,
        wasOffline: true,
        capturedAt: entry.capturedAt,
        clientEventId: entry.queueId,
      });
      if (outcome.ok) {
        await params.store.remove(entry.queueId);
        syncedCount += 1;
      } else {
        await params.store.markError(entry.queueId, outcome.error ?? 'Falha ao sincronizar.');
        failedCount += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha de rede ao sincronizar.';
      await params.store.markError(entry.queueId, message);
      failedCount += 1;
    }
  }

  return { syncedCount, expiredCount, failedCount, remainingCount: failedCount };
}

export async function syncOfflineCheckins(params: {
  readonly maxHours: number;
  readonly submit: (payload: RecordLocationCheckinInput) => Promise<{ readonly ok: boolean; readonly error?: string }>;
  readonly store?: OfflineQueueStore;
  readonly now?: Date;
}): Promise<OfflineSyncResult> {
  const store = params.store ?? DEFAULT_STORE;
  const now = params.now ?? new Date();
  if (params.store !== undefined) {
    return runSyncLoop({ maxHours: params.maxHours, submit: params.submit, store, now });
  }
  if (syncInFlight !== null) return syncInFlight;
  syncInFlight = runSyncLoop({ maxHours: params.maxHours, submit: params.submit, store, now }).finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}

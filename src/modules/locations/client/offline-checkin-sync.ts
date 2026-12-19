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

export async function syncOfflineCheckins(params: {
  readonly maxHours: number;
  readonly submit: (payload: RecordLocationCheckinInput) => Promise<{ readonly ok: boolean; readonly error?: string }>;
  readonly store?: OfflineQueueStore;
  readonly now?: Date;
}): Promise<OfflineSyncResult> {
  const store = params.store ?? DEFAULT_STORE;
  const now = params.now ?? new Date();
  const entries = await store.list();

  let syncedCount = 0;
  let expiredCount = 0;
  let failedCount = 0;

  for (const entry of entries) {
    if (isOfflineCheckinExpired(new Date(entry.capturedAt), now, params.maxHours)) {
      await store.remove(entry.queueId);
      expiredCount += 1;
      continue;
    }

    const outcome = await params.submit({
      ...entry.payload,
      wasOffline: true,
      capturedAt: entry.capturedAt,
    });
    if (outcome.ok) {
      await store.remove(entry.queueId);
      syncedCount += 1;
    } else {
      await store.markError(entry.queueId, outcome.error ?? 'Falha ao sincronizar.');
      failedCount += 1;
    }
  }

  return { syncedCount, expiredCount, failedCount, remainingCount: failedCount };
}

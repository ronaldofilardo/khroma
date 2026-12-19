import type { RecordLocationCheckinInput } from '../location-schemas';

export type PendingOfflineCheckin = {
  readonly queueId: string;
  readonly capturedAt: string;
  readonly payload: RecordLocationCheckinInput;
  readonly attempts: number;
  readonly lastError: string | null;
};

export type OfflineSyncResult = {
  readonly syncedCount: number;
  readonly expiredCount: number;
  readonly failedCount: number;
  readonly remainingCount: number;
};

export type OfflineQueueStore = {
  readonly list: () => Promise<readonly PendingOfflineCheckin[]>;
  readonly remove: (queueId: string) => Promise<void>;
  readonly markError: (queueId: string, message: string) => Promise<void>;
};

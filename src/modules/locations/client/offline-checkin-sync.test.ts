import { describe, expect, it, vi } from 'vitest';
import { syncOfflineCheckins } from './offline-checkin-sync';
import type { OfflineQueueStore, PendingOfflineCheckin } from './offline-checkin-types';

const BASE_PAYLOAD = {
  consumerAccountId: '22222222-2222-4222-8222-222222222222',
  locationId: '33333333-3333-4333-8333-333333333333',
  kind: 'REGISTER' as const,
  proofMethod: 'QR_CODE' as const,
  noSignal: false,
  latitude: -23.55052,
  longitude: -46.63331,
  accuracyMeters: 12,
  wasOffline: true,
  entries: [{ contractItemId: '55555555-5555-4555-8555-555555555555' }],
};

function makeEntry(queueId: string, capturedAt: string): PendingOfflineCheckin {
  return { queueId, capturedAt, payload: { ...BASE_PAYLOAD, capturedAt }, attempts: 0, lastError: null };
}

function makeStore(entries: readonly PendingOfflineCheckin[]): OfflineQueueStore & {
  removed: string[];
  errors: Array<[string, string]>;
} {
  const removed: string[] = [];
  const errors: Array<[string, string]> = [];
  return {
    removed,
    errors,
    list: async () => entries,
    remove: async (queueId) => { removed.push(queueId); },
    markError: async (queueId, message) => { errors.push([queueId, message]); },
  };
}

describe('offline-checkin-sync', () => {
  const NOW = new Date('2026-12-19T12:00:00.000Z');

  it('sincroniza registro válido enviando wasOffline true e remove da fila', async () => {
    const store = makeStore([makeEntry('q-1', '2026-12-19T10:00:00.000Z')]);
    const submit = vi.fn().mockResolvedValue({ ok: true });

    const result = await syncOfflineCheckins({ maxHours: 48, submit, store, now: NOW });

    expect(result).toEqual({ syncedCount: 1, expiredCount: 0, failedCount: 0, remainingCount: 0 });
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ wasOffline: true, capturedAt: '2026-12-19T10:00:00.000Z' }));
    expect(store.removed).toEqual(['q-1']);
  });

  it('descarta registro expirado sem tentar enviar ao servidor', async () => {
    const store = makeStore([makeEntry('q-old', '2026-12-16T08:00:00.000Z')]);
    const submit = vi.fn().mockResolvedValue({ ok: true });

    const result = await syncOfflineCheckins({ maxHours: 48, submit, store, now: NOW });

    expect(result).toEqual({ syncedCount: 0, expiredCount: 1, failedCount: 0, remainingCount: 0 });
    expect(submit).not.toHaveBeenCalled();
    expect(store.removed).toEqual(['q-old']);
  });

  it('mantém na fila e registra erro quando o envio falha por rede', async () => {
    const store = makeStore([makeEntry('q-fail', '2026-12-19T11:30:00.000Z')]);
    const submit = vi.fn().mockResolvedValue({ ok: false, error: 'Sem conexão' });

    const result = await syncOfflineCheckins({ maxHours: 48, submit, store, now: NOW });

    expect(result).toEqual({ syncedCount: 0, expiredCount: 0, failedCount: 1, remainingCount: 1 });
    expect(store.removed).toEqual([]);
    expect(store.errors).toEqual([['q-fail', 'Sem conexão']]);
  });

  it('captura exceção de rede e segue processando o restante da fila', async () => {
    const store = makeStore([
      makeEntry('q-throw', '2026-12-19T11:00:00.000Z'),
      makeEntry('q-ok', '2026-12-19T11:30:00.000Z'),
    ]);
    const submit = vi.fn()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({ ok: true });

    const result = await syncOfflineCheckins({ maxHours: 48, submit, store, now: NOW });

    expect(result).toEqual({ syncedCount: 1, expiredCount: 0, failedCount: 1, remainingCount: 1 });
    expect(store.removed).toEqual(['q-ok']);
    expect(store.errors).toEqual([['q-throw', 'Network down']]);
  });
});

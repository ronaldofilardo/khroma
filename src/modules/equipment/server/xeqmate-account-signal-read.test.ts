import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { loadXeqmateSignalsByAccounts } from './xeqmate-account-signal-read';

describe('loadXeqmateSignalsByAccounts', () => {
  it('retorna mapa vazio quando não há contas', async () => {
    const res = await loadXeqmateSignalsByAccounts({} as unknown as TenantTransaction, []);
    expect(res.size).toBe(0);
  });

  it('resolve sinais com bloqueios de org/conta e pulsos XEQMATE', async () => {
    const tx = {
      accessBlock: {
        findMany: vi.fn().mockResolvedValueOnce([
          { organizationId: 'o-1', scope: 'INTEGRADOR', consumerAccountId: null },
          { organizationId: 'o-2', scope: 'CONTA', consumerAccountId: 'ca-2' },
        ]),
      },
      outboxEvent: {
        findMany: vi.fn().mockResolvedValueOnce([
          { eventType: 'SIGNAL_AUTHORIZED', payload: { trigger: 'PAYMENT', target: { consumerAccountId: 'ca-3' } }, createdAt: new Date('2026-12-01T00:00:00Z') },
          { eventType: 'IGNORED_DUP', payload: { target: { consumerAccountId: 'ca-3' } }, createdAt: new Date('2026-11-01T00:00:00Z') },
          { eventType: 'MALFORMED', payload: null, createdAt: new Date('2026-11-01T00:00:00Z') },
          { eventType: 'NO_TARGET', payload: { trigger: 'X' }, createdAt: new Date('2026-11-01T00:00:00Z') },
          { eventType: 'EMPTY_ACC', payload: { target: { consumerAccountId: '' } }, createdAt: new Date('2026-11-01T00:00:00Z') },
        ]),
      },
    } as unknown as TenantTransaction;

    const map = await loadXeqmateSignalsByAccounts(tx, [
      { id: 'ca-1', organizationId: 'o-1', activeLicenseCount: 1 },
      { id: 'ca-2', organizationId: 'o-2', activeLicenseCount: 1 },
      { id: 'ca-3', organizationId: 'o-3', activeLicenseCount: 2 },
    ]);
    expect(map.size).toBe(3);
  });

  it('tolera tx sem accessBlock/outboxEvent (fallback defensivo)', async () => {
    const map = await loadXeqmateSignalsByAccounts(
      {} as unknown as TenantTransaction,
      [{ id: 'ca-1', organizationId: 'o-1', activeLicenseCount: 0 }],
    );
    expect(map.size).toBe(1);
  });
});

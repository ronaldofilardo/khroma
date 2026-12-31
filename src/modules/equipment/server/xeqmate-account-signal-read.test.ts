import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { loadXeqmateSignalsByAccounts } from './xeqmate-account-signal-read';

describe('loadXeqmateSignalsByAccounts', () => {
  it('retorna mapa vazio quando não há contas', async () => {
    const res = await loadXeqmateSignalsByAccounts({} as unknown as TenantTransaction, []);
    expect(res.size).toBe(0);
  });

  it('distingue OK financeiro (readyToRelease) de sinal já liberado e corte prévio', async () => {
    const tx = {
      accessBlock: { findMany: vi.fn().mockResolvedValueOnce([]) },
      outboxEvent: {
        findMany: vi.fn().mockResolvedValueOnce([
          { eventType: 'LICENSE_GRANTED', payload: { trigger: 'CLOSING_SETTLED', target: { consumerAccountId: 'ca-ativo' } }, createdAt: new Date('2026-12-20T00:00:00Z') },
          { eventType: 'LICENSE_GRANTED', payload: { trigger: 'PROCESSOR_SIMULATED_RELEASE', target: { consumerAccountId: 'ca-ativo' } }, createdAt: new Date('2026-12-10T00:00:00Z') },
          { eventType: 'LICENSE_GRANTED', payload: { trigger: 'ACCESS_RELEASED', target: { consumerAccountId: 'ca-religar' } }, createdAt: new Date('2026-12-20T00:00:00Z') },
          { eventType: 'LICENSE_REVOKED', payload: { trigger: 'ACCESS_BLOCKED', target: { consumerAccountId: 'ca-religar' } }, createdAt: new Date('2026-12-15T00:00:00Z') },
          { eventType: 'LICENSE_GRANTED', payload: { trigger: 'PROCESSOR_SIMULATED_RELEASE', target: { consumerAccountId: 'ca-religar' } }, createdAt: new Date('2026-12-01T00:00:00Z') },
        ]),
      },
    } as unknown as TenantTransaction;

    const map = await loadXeqmateSignalsByAccounts(tx, [
      { id: 'ca-ativo', organizationId: 'o-1', activeLicenseCount: 2 },
      { id: 'ca-religar', organizationId: 'o-1', activeLicenseCount: 2 },
    ]);

    expect(map.get('ca-ativo')?.status).toBe('ATIVO');
    expect(map.get('ca-religar')?.status).toBe('AGUARDANDO_SINAL');
    expect(map.get('ca-religar')?.readyToRelease).toBe(true);
  });

  it('ignora MANUALLY_DISABLED de item único e mantém conta ATIVO enquanto há outras licenças', async () => {
    const tx = {
      accessBlock: { findMany: vi.fn().mockResolvedValueOnce([]) },
      outboxEvent: {
        findMany: vi.fn().mockResolvedValueOnce([
          { eventType: 'LICENSE_REVOKED', payload: { trigger: 'MANUALLY_DISABLED', target: { consumerAccountId: 'ca-1' } }, createdAt: new Date('2026-12-30T10:00:00Z') },
          { eventType: 'LICENSE_GRANTED', payload: { trigger: 'PROCESSOR_SIMULATED_RELEASE', target: { consumerAccountId: 'ca-1' } }, createdAt: new Date('2026-12-20T10:00:00Z') },
        ]),
      },
    } as unknown as TenantTransaction;

    const map = await loadXeqmateSignalsByAccounts(tx, [{ id: 'ca-1', organizationId: 'o-1', activeLicenseCount: 4 }]);
    expect(map.get('ca-1')?.status).toBe('ATIVO');
  });

  it('tolera tx sem accessBlock/outboxEvent (fallback defensivo)', async () => {
    const map = await loadXeqmateSignalsByAccounts(
      {} as unknown as TenantTransaction,
      [{ id: 'ca-1', organizationId: 'o-1', activeLicenseCount: 0 }],
    );
    expect(map.get('ca-1')?.status).toBe('INATIVO');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryIntegratorCardsRaw } from './faturamento-integrator-cards-repository';

const mockTx = {
  organization: { findMany: vi.fn() },
  accessBlock: { findMany: vi.fn() },
  charge: { findMany: vi.fn(), groupBy: vi.fn() },
  closingReport: { findMany: vi.fn() },
} as unknown as TenantTransaction;

describe('queryIntegratorCardsRaw', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mockTx.accessBlock.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.charge.findMany).mockResolvedValue([]);
    vi.mocked(mockTx.charge.groupBy).mockResolvedValue([]);
    vi.mocked(mockTx.closingReport.findMany).mockResolvedValue([]);
  });

  it('retorna listas vazias sem consultar cobranças quando não há integradores', async () => {
    vi.mocked(mockTx.organization.findMany)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    const res = await queryIntegratorCardsRaw(mockTx, '2026-12', {});
    expect(res.integrators).toEqual([]);
    expect(res.openCharges).toEqual([]);
    expect(mockTx.charge.findMany).not.toHaveBeenCalled();
  });

  it('aplica filtros opcionais e carrega blocos, cobranças e fechamentos', async () => {
    vi.mocked(mockTx.organization.findMany)
      .mockResolvedValueOnce([{ id: 'int-1', name: 'Int 1' }] as never)
      .mockResolvedValueOnce([{ id: 'mgr-1', name: 'Mgr 1' }] as never);

    const res = await queryIntegratorCardsRaw(mockTx, '2026-12', {
      nameContains: 'Int',
      documentHash: 'hash-1',
      managerId: 'mgr-1',
      settlementDay: 10,
    });
    expect(res.integrators).toHaveLength(1);
    expect(mockTx.organization.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          documentHash: 'hash-1',
          managerId: 'mgr-1',
          settlementDay: 10,
        }),
      }),
    );
    expect(mockTx.closingReport.findMany).toHaveBeenCalledTimes(1);
  });
});

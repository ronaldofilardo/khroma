import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  buildCurrentMapFromLicensePrices,
  buildMergedSnapshot,
  syncSnapshotToLicensePrices,
} from './comodato-license-sync';

describe('comodato-license-sync extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('agrupa preços abertos por prazo e mescla snapshot preservando existentes', () => {
    const map = buildCurrentMapFromLicensePrices([
      { id: '1', productId: 'p-1', termMonths: 24, amount: { toString: () => '100' } },
      { id: '2', productId: 'p-1', termMonths: 36, amount: { toString: () => '90' } },
      { id: '3', productId: 'p-1', termMonths: 48, amount: { toString: () => '80' } },
    ]);
    expect(map.get('p-1')).toEqual({ productId: 'p-1', price24: 100, price36: 90, price48: 80 });

    const merged = buildMergedSnapshot(
      ['p-1', 'p-2', 'p-3'],
      map,
      [{ productId: 'p-2', price24: 50, price36: null, price48: null }],
    );
    expect(merged[0]).toEqual({ productId: 'p-1', price24: 100, price36: 90, price48: 80 });
    expect(merged[1]).toEqual({ productId: 'p-2', price24: 50, price36: null, price48: null });
    expect(merged[2]).toEqual({ productId: 'p-3', price24: null, price36: null, price48: null });
  });

  it('sincroniza apenas preços alterados, fecha vigentes e cria novos', async () => {
    const findFirst = vi.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'old-36', amount: { toString: () => '90' } })
      .mockResolvedValueOnce({ id: 'old-48', amount: { toString: () => '80' } });
    const update = vi.fn().mockResolvedValue({});
    const create = vi.fn().mockResolvedValue({});
    const tx = { licensePrice: { findFirst, update, create } } as unknown as TenantTransaction;

    const changed = await syncSnapshotToLicensePrices(
      tx,
      [{ productId: 'p-1', price24: null, price36: 90, price48: 75 }],
      new Date('2027-01-01T00:00:00.000Z'),
    );
    expect(changed).toBe(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
  });
});

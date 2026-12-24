import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { parseValidDdds, upsertManagerDddRoutes } from './manager-ddd-route-service';
import { syncManagerDddsOnUpdate } from './manager-update-ddd-sync';

function createTx(conflicting: { ddd: string }[] = [], existing: { ddd: string }[] = []) {
  return {
    dddRoute: {
      findMany: vi.fn().mockResolvedValueOnce(existing).mockResolvedValueOnce(conflicting),
      deleteMany: vi.fn().mockResolvedValue({ count: existing.length }),
      upsert: vi.fn().mockResolvedValue({}),
    },
  } as unknown as TenantTransaction;
}

describe('manager-ddd-route-service e sync', () => {
  it('parseValidDdds filtra únicos de 2 dígitos ordenados', () => {
    expect(parseValidDdds('42, 11; 11 999 a')).toEqual(['11', '42']);
    expect(parseValidDdds('   ')).toEqual([]);
  });

  it('upsertManagerDddRoutes recusa sobrescrita de DDD de outro parceiro sem allowReassign', async () => {
    const tx = {
      dddRoute: { findMany: vi.fn().mockResolvedValueOnce([{ ddd: '11' }]), upsert: vi.fn() },
    } as unknown as TenantTransaction;
    await expect(upsertManagerDddRoutes(tx, 'org-1', 'SP', '11, 12')).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('upsertManagerDddRoutes permite reatribuição quando allowReassign é true', async () => {
    const tx = {
      dddRoute: { findMany: vi.fn(), upsert: vi.fn().mockResolvedValue({}) },
    } as unknown as TenantTransaction;
    await upsertManagerDddRoutes(tx, 'org-1', 'SP', '11, 12', { allowReassign: true });
    expect(tx.dddRoute.upsert).toHaveBeenCalledTimes(2);
  });

  it('syncManagerDddsOnUpdate retorna vazio quando undefined e rejeita texto sem DDD válido', async () => {
    const tx = createTx();
    expect(await syncManagerDddsOnUpdate(tx, { orgId: 'o-1', region: 'SP' })).toEqual({});
    await expect(
      syncManagerDddsOnUpdate(tx, { orgId: 'o-1', region: 'SP', assignedDdds: 'abc' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('syncManagerDddsOnUpdate limpa rotas quando string vazia explícita', async () => {
    const tx = createTx([], [{ ddd: '11' }]);
    const diff = await syncManagerDddsOnUpdate(tx, { orgId: 'o-1', region: 'SP', assignedDdds: '  ' });
    expect(diff).toEqual({ previousDdds: ['11'], nextDdds: [] });
    expect(tx.dddRoute.deleteMany).toHaveBeenCalledTimes(1);
  });
});

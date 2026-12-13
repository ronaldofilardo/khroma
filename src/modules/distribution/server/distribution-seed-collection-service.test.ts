import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { collectSeeds } from './distribution-seed-collection-service';
import { collectPaidActivationSeeds } from './distribution-activation-seeds';

describe('distribution seed collection', () => {
  it('exclui linhas com contestação ABERTA ou CANCELADA e resolve gestores em lote', async () => {
    const fakeTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul' }]) },
    } as unknown as TenantTransaction;

    const result = await collectSeeds(fakeTx, [
      {
        id: 'rep-1',
        organizationId: 'int-1',
        managerId: 'mgr-1',
        disputes: [{ lineId: 'line-cancelada' }],
        lines: [
          { id: 'line-valida', type: 'LICENSE', productId: 'prod-1', quantity: 1, amount: 100 },
          { id: 'line-cancelada', type: 'LICENSE', productId: 'prod-1', quantity: 1, amount: 50 },
          { id: 'line-fee', type: 'FEE', productId: null, quantity: 1, amount: 2 },
        ],
      },
    ]);

    const seed = result.seeds.get('prod-1');
    expect(seed?.contributions).toEqual([
      {
        reportId: 'rep-1',
        organizationId: 'int-1',
        managerId: 'mgr-1',
        managerName: 'Gestor Sul',
        licenseCount: 1,
        amount: 100,
      },
    ]);
    expect(result.feeExcludedAmount).toBe(2);
  });

  it('inclui 1ªs licenças pagas no período e exclui taxa da base', async () => {
    const fakeTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul' }]) },
      charge: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'chg-1',
            organizationId: 'int-1',
            managerId: 'mgr-1',
            items: [
              { type: 'SERVICO', productId: 'prod-1', quantity: 1, amount: 408.13 },
              { type: 'FEE', productId: null, quantity: 1, amount: 2 },
            ],
          },
        ]),
      },
    } as unknown as TenantTransaction;

    const seeds = new Map();
    const feeExcluded = await collectPaidActivationSeeds(fakeTx, '2026-12', seeds, 0);

    expect(feeExcluded).toBe(2);
    expect(seeds.get('prod-1')?.contributions[0]).toMatchObject({
      reportId: 'activation:chg-1',
      amount: 408.13,
      managerName: 'Gestor Sul',
    });
  });
});

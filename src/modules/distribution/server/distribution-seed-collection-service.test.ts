import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { collectSeeds } from './distribution-seed-collection-service';
import { collectPaidActivationSeeds } from './distribution-activation-seeds';

describe('distribution seed collection', () => {
  it('exclui linhas com contestação ABERTA ou CANCELADA e resolve perfil do gestor em lote', async () => {
    const fakeTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul', commissionPercent: 12 }]),
      },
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
        managerCommissionPercent: 12,
        licenseCount: 1,
        effectiveLicenseUnits: 1,
        amount: 100,
      },
    ]);
    expect(result.feeExcludedAmount).toBe(2);
  });

  it('proporcionaliza effectiveLicenseUnits em linhas pro-rata (licenseCycle = 2)', async () => {
    const at = new Date('2026-12-15T00:00:00.000Z');
    const fakeTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul', commissionPercent: 10 }]),
      },
      consumerAccount: {
        findMany: vi.fn().mockResolvedValue([{ id: 'acc-1', contractTermMonths: 24 }]),
      },
      licensePrice: {
        findMany: vi.fn().mockResolvedValue([
          {
            productId: 'prod-1',
            termMonths: 24,
            validFrom: new Date('2026-12-01T00:00:00.000Z'),
            validTo: null,
            amount: 100,
          },
        ]),
      },
    } as unknown as TenantTransaction;

    const result = await collectSeeds(
      fakeTx,
      [
        {
          id: 'rep-2',
          organizationId: 'int-1',
          managerId: 'mgr-1',
          lines: [
            { id: 'line-prorata', type: 'LICENSE', productId: 'prod-1', consumerAccountId: 'acc-1', licenseCycle: 2, quantity: 1, amount: 40 },
          ],
        },
      ],
      at,
    );

    expect(result.seeds.get('prod-1')?.contributions[0]).toMatchObject({
      licenseCount: 1,
      effectiveLicenseUnits: 0.4,
      amount: 40,
      managerCommissionPercent: 10,
    });
  });

  it('inclui 1ªs licenças pagas no período e exclui taxa da base', async () => {
    const fakeTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul', commissionPercent: 10 }]),
      },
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
      managerCommissionPercent: 10,
      effectiveLicenseUnits: 1,
    });
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { collectPaidComodatoSeeds } from './distribution-comodato-seeds';

describe('collectPaidComodatoSeeds', () => {
  it('inclui parcela de comodato quitada no período e ignora parcela 1 já vinculada à ativação', async () => {
    const fakeTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor Sul', commissionPercent: 10 }]),
      },
      comodatoInstallment: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'inst-1',
            organizationId: 'int-1',
            managerId: 'mgr-1',
            amount: 150,
            comodatoCharge: { productId: 'prod-hw', quantity: 1 },
            chargeItems: [{ id: 'ci-activation' }],
          },
          {
            id: 'inst-2',
            organizationId: 'int-1',
            managerId: 'mgr-1',
            amount: 150,
            comodatoCharge: { productId: 'prod-hw', quantity: 1 },
            chargeItems: [],
          },
        ]),
      },
    } as unknown as TenantTransaction;

    const seeds = new Map();
    await collectPaidComodatoSeeds(fakeTx, '2026-12', seeds);

    const hwSeed = seeds.get('prod-hw');
    expect(hwSeed?.contributions).toHaveLength(1);
    expect(hwSeed?.contributions[0]).toMatchObject({
      reportId: 'comodato:inst-2',
      organizationId: 'int-1',
      managerId: 'mgr-1',
      managerCommissionPercent: 10,
      licenseCount: 1,
      amount: 150,
    });
  });
});

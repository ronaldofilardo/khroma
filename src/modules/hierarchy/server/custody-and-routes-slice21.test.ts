import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { reactivateCustodiedUsers } from './integrator-custody-reactivate';
import { transferActiveDddRoutes } from './portfolio-transfer-routes';

describe('Slice 2.1 — custódia e transferência de rotas DDD', () => {
  it('reactivateCustodiedUsers reativa apenas usuários IN_CUSTODY e não deletados', async () => {
    const updateMany = vi.fn(async () => ({ count: 2 }));
    const tx = { user: { updateMany } } as unknown as TenantTransaction;

    const count = await reactivateCustodiedUsers(tx, 'org-int-1');

    expect(count).toBe(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-int-1', status: 'IN_CUSTODY', deletedAt: null },
      data: { status: 'ACTIVE' },
    });
  });

  it('transferActiveDddRoutes migra apenas rotas ativas do gestor de origem', async () => {
    const updateMany = vi.fn(async () => ({ count: 3 }));
    const tx = { dddRoute: { updateMany } } as unknown as TenantTransaction;

    const count = await transferActiveDddRoutes(tx, 'org-old', 'org-new', 'user-sup');

    expect(count).toBe(3);
    expect(updateMany).toHaveBeenCalledWith({
      where: { responsibleOrgId: 'org-old', active: true },
      data: { responsibleOrgId: 'org-new', updatedBy: 'user-sup' },
    });
  });
});

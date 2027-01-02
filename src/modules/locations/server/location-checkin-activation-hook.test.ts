import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { promotePendingLocationItemsOnCheckin } from './location-checkin-activation-hook';

const session: Session = {
  sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'integ@khroma.local',
  expiresAt: new Date(Date.now() + 3600000),
};

describe('promotePendingLocationItemsOnCheckin', () => {
  it('promove itens pagos em AGUARDANDO_LOCALIZACAO e sincroniza inventario e componentes', async () => {
    const invUpdate = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValueOnce([{ id: 'srv-1', serialNumber: null, equipmentKitId: null, parentItem: { serialNumber: 'TOT-01' } }]).mockResolvedValueOnce([]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentInventory: {
        updateMany: invUpdate,
        findMany: vi.fn().mockResolvedValue([{ id: 'parent-inv-1' }]),
      },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    } as unknown as TenantTransaction;

    const promoted = await promotePendingLocationItemsOnCheckin(tx, {
      session, consumerAccountId: 'acc-1', checkedInAssets: [{ id: 'hw-1', equipmentKitId: null }],
      hasValidCoords: true, now: new Date(),
    });
    expect(promoted).toEqual(['srv-1']);
    expect(invUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { parentInventoryId: { in: ['parent-inv-1'] }, assignedOrgId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    }));
  });

  it('nao promove nada quando check-in nao possui coordenadas validas', async () => {
    const findMany = vi.fn();
    const tx = { contractItem: { findMany } } as unknown as TenantTransaction;
    const promoted = await promotePendingLocationItemsOnCheckin(tx, {
      session, consumerAccountId: 'acc-1', checkedInAssets: [{ id: 'hw-1', equipmentKitId: null }],
      hasValidCoords: false, now: new Date(),
    });
    expect(promoted).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });
});

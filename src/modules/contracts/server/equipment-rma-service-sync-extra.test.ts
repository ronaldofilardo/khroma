import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  resolveTerm: vi.fn(),
  preloadLinks: vi.fn(),
  createServices: vi.fn(),
  migrateServices: vi.fn(),
}));

vi.mock('./account-term-persist', () => ({ resolveOrPersistAccountTermMonths: mocks.resolveTerm }));
vi.mock('./kit-hardware-service-links', () => ({ preloadHardwareServiceLinks: mocks.preloadLinks }));
vi.mock('./equipment-kit-member-services', () => ({ createKitEquipmentServices: mocks.createServices }));
vi.mock('./equipment-rma-services-migration', () => ({ migrateRmaChildServices: mocks.migrateServices }));

import { syncRmaEquipmentServices } from './equipment-rma-service-sync';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 'i@khroma.local', role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

describe('syncRmaEquipmentServices extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resolveTerm.mockResolvedValue(24);
    mocks.migrateServices.mockResolvedValue([]);
    mocks.createServices.mockResolvedValue([]);
  });

  it('pré-carrega produtos obrigatórios quando requiredIds não é vazio', async () => {
    mocks.preloadLinks.mockResolvedValueOnce({
      allowedServicesByHardwareId: new Map([['prod-1', new Set(['svc-1'])]]),
      requiredServiceIdsByHardwareId: new Map([['prod-1', new Set(['svc-1'])]]),
    });
    const tx = {
      product: { findMany: vi.fn().mockResolvedValue([{ id: 'svc-1', code: 'S1', name: 'Svc', isHardware: false, licensePrices: [] }]) },
    } as unknown as TenantTransaction;

    await syncRmaEquipmentServices(tx, session, {
      oldItemId: 'old-1',
      replacement: { id: 'new-1', productId: 'prod-1' } as never,
      consumerAccountId: 'acc-1',
      kitId: 'kit-1',
      now: new Date(),
    });
    expect(tx.product.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.createServices).toHaveBeenCalledWith(
      tx, session, expect.objectContaining({ batchContext: expect.any(Object) }),
    );
  });

  it('suporta hardwareId nulo sem consultar product.findMany', async () => {
    mocks.preloadLinks.mockResolvedValueOnce({
      allowedServicesByHardwareId: new Map(),
      requiredServiceIdsByHardwareId: new Map(),
    });
    await syncRmaEquipmentServices({} as TenantTransaction, session, {
      oldItemId: 'old-1',
      replacement: { id: 'new-1', productId: null } as never,
      consumerAccountId: 'acc-1',
      kitId: 'kit-1',
      now: new Date(),
    });
    expect(mocks.createServices).toHaveBeenCalledTimes(1);
  });
});

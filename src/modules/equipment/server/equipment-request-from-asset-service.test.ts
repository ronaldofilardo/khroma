import { describe, expect, it, vi } from 'vitest';
import { requestEquipmentForAsset } from './equipment-request-from-asset-service';
import type { Session } from '@/server/session';

function buildIntegratorSession(): Session {
  return {
    sessionId: 'sess-integ',
    userId: 'user-integ',
    organizationId: 'org-integ-1',
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrator@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('requestEquipmentForAsset', () => {
  it('cria pedido de 1 unidade vinculado ao ativo e direcionado ao gestor', async () => {
    const createMock = vi.fn().mockResolvedValue({ id: 'req-1', destination: 'GESTOR_DISTRIBUIDOR' });
    currentMockTx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'asset-1',
          consumerAccountId: 'consumer-1',
          productId: 'prod-1',
          serialNumber: null,
          replacedByItemId: null,
          product: { id: 'prod-1', code: 'TOT01', name: 'Totem', isHardware: true, active: true, deletedAt: null },
        }),
      },
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: createMock,
      },
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1',
          managerId: 'dist-1',
          manager: { id: 'dist-1', name: 'Distribuidor SP', isDistributor: true },
        }),
      },
    };

    const result = await requestEquipmentForAsset(buildIntegratorSession(), {
      itemId: 'asset-1',
      notes: 'Prioridade',
    });

    expect(result.id).toBe('req-1');
    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'GESTOR_DISTRIBUIDOR',
        quantity: 1,
        consumerAccountId: 'consumer-1',
        contractItemId: 'asset-1',
      }),
      include: expect.any(Object),
    });
  });

  it('bloqueia pedido duplicado para o mesmo ativo', async () => {
    currentMockTx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'asset-1',
          consumerAccountId: 'consumer-1',
          productId: 'prod-1',
          serialNumber: null,
          replacedByItemId: null,
          product: { id: 'prod-1', code: 'TOT01', name: 'Totem', isHardware: true, active: true, deletedAt: null },
        }),
      },
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue({ id: 'req-open' }),
        create: vi.fn(),
      },
    };

    await expect(
      requestEquipmentForAsset(buildIntegratorSession(), { itemId: 'asset-1' }),
    ).rejects.toThrow('Já existe uma solicitação de remessa em aberto');
  });

  it('bloqueia ativo que já possui número de série', async () => {
    currentMockTx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'asset-1',
          consumerAccountId: 'consumer-1',
          productId: 'prod-1',
          serialNumber: 'SN-001',
          replacedByItemId: null,
          product: { id: 'prod-1', code: 'TOT01', name: 'Totem', isHardware: true, active: true, deletedAt: null },
        }),
      },
    };

    await expect(
      requestEquipmentForAsset(buildIntegratorSession(), { itemId: 'asset-1' }),
    ).rejects.toThrow('já possui número de série');
  });
});

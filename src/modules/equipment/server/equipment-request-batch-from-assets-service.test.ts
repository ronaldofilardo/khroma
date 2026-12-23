import { describe, expect, it, vi } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { requestEquipmentForAssetsBatch } from './equipment-request-batch-from-assets-service';

function buildIntegratorSession(): Session {
  return {
    sessionId: 'sess-integ', userId: 'user-integ', organizationId: 'org-integ-1',
    role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'int@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

const VALID_PRODUCT = { isHardware: true, active: true, deletedAt: null };

describe('requestEquipmentForAssetsBatch', () => {
  it('cria 1 pedido por ativo elegível do kit e grava auditoria em transação única', async () => {
    const createManyAndReturn = vi.fn().mockResolvedValueOnce([
      { id: 'req-1', requestCode: 'PED-1', contractItemId: 'a1', destination: 'GESTOR_DISTRIBUIDOR' },
      { id: 'req-2', requestCode: 'PED-2', contractItemId: 'a2', destination: 'GESTOR_DISTRIBUIDOR' },
    ]);
    const auditCreate = vi.fn().mockResolvedValue({});
    const accountUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    currentMockTx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'a1', consumerAccountId: 'acc-1', productId: 'p1', isThirdPartyHardware: false, serialNumber: null, replacedByItemId: null, product: VALID_PRODUCT },
          { id: 'a2', consumerAccountId: 'acc-1', productId: 'p2', isThirdPartyHardware: false, serialNumber: null, replacedByItemId: null, product: VALID_PRODUCT },
        ]),
      },
      consumerAccount: { updateMany: accountUpdateMany },
      equipmentRequest: { findMany: vi.fn().mockResolvedValue([]), createManyAndReturn },
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1', managerId: 'dist-1', manager: { id: 'dist-1', name: 'Dist SP', isDistributor: true },
        }),
      },
      auditLog: { create: auditCreate },
    };

    const result = await requestEquipmentForAssetsBatch(buildIntegratorSession(), {
      itemIds: ['a1', 'a2', 'a1'],
      notes: 'Portaria',
    });

    expect(result.count).toBe(2);
    expect(createManyAndReturn).toHaveBeenCalledTimes(1);
    expect(accountUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'acc-1', dueDayLockedAt: null } }));
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_BATCH_ASSET_EQUIPMENT_REQUESTS' }),
    });
  });

  it('rejeita lista vazia e ativo não encontrado', async () => {
    await expect(requestEquipmentForAssetsBatch(buildIntegratorSession(), { itemIds: [] })).rejects.toThrow(ValidationError);
    currentMockTx = {
      contractItem: { findMany: vi.fn().mockResolvedValue([]) },
      equipmentRequest: { findMany: vi.fn().mockResolvedValue([]) },
    };
    await expect(requestEquipmentForAssetsBatch(buildIntegratorSession(), { itemIds: ['a1'] })).rejects.toThrow(NotFoundError);
  });

  it('bloqueia ativo que já possui S/N ou solicitação aberta', async () => {
    currentMockTx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'a1', consumerAccountId: 'acc-1', productId: 'p1', isThirdPartyHardware: false, serialNumber: 'SN-1', replacedByItemId: null, product: VALID_PRODUCT },
        ]),
      },
      equipmentRequest: { findMany: vi.fn().mockResolvedValue([]) },
    };
    await expect(requestEquipmentForAssetsBatch(buildIntegratorSession(), { itemIds: ['a1'] })).rejects.toThrow(ConflictError);

    currentMockTx = {
      contractItem: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'a1', consumerAccountId: 'acc-1', productId: 'p1', isThirdPartyHardware: false, serialNumber: null, replacedByItemId: null, product: VALID_PRODUCT },
        ]),
      },
      equipmentRequest: { findMany: vi.fn().mockResolvedValue([{ contractItemId: 'a1' }]) },
    };
    await expect(requestEquipmentForAssetsBatch(buildIntegratorSession(), { itemIds: ['a1'] })).rejects.toThrow(ConflictError);
  });
});

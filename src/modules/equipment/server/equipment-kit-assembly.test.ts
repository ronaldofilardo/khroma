import { describe, expect, it, vi } from 'vitest';
import { assembleAndDispatchKit } from './equipment-kit-assembly-service';
import type { Session } from '@/server/session';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-distribuidor-01',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'distribuidor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('assembleAndDispatchKit', () => {
  it('monta kit vinculando componentes ao totem e despacha sem gravar consumidor em transito', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integrador-99',
          isDistributor: false,
          managerId: 'org-distribuidor-01',
        }),
      },
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-01',
          productId: 'prod-totem',
          status: 'ESTOQUE_GESTOR',
          distributorOrgId: 'org-distribuidor-01',
          parentInventoryId: null,
        }),
        findMany: vi.fn().mockResolvedValue([
          { id: 'cam-uuid-1', serialNumber: 'CAM-01' },
          { id: 'cam-uuid-2', serialNumber: 'CAM-02' },
        ]),
        updateMany: vi.fn()
          .mockResolvedValueOnce({ count: 2 })
          .mockResolvedValueOnce({ count: 1 }),
      },
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-kit-01',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-distribuidor-01',
          requesterOrgId: 'org-integrador-99',
          productId: 'prod-totem',
          quantity: 1,
          status: 'PENDENTE',
          isKit: true,
          kitCamerasCount: 2,
          kitCameraProductId: null,
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentRequestFulfillment: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 3 }) },
    };
    activeMockTx = mockTx;

    const result = await assembleAndDispatchKit(buildGestorSession(), {
      parentSerial: 'TOT-01',
      componentSerials: ['CAM-01', 'CAM-02'],
      integratorOrgId: 'org-integrador-99',
      consumerAccountId: 'consumer-target-1',
      requestId: 'req-kit-01',
    });

    expect(result.parentSerial).toBe('TOT-01');
    expect(result.componentCount).toBe(2);
    expect(mockTx.equipmentInventory.updateMany).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ currentConsumerAccountId: expect.anything() }),
      }),
    );
    expect(mockTx.equipmentRequestFulfillment.createMany).toHaveBeenCalled();
    expect(mockTx.equipmentMovement.createMany).toHaveBeenCalled();
    expect(mockTx.equipmentRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-kit-01' },
      data: expect.objectContaining({ status: 'ATENDIDO' }),
    });
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { confirmHardwareReceipt } from './equipment-receipt-service';
import { verifyAndAcceptKit } from './equipment-kit-receipt-service';
import { returnHardwareToGestor } from './equipment-return-service';

function makeSession(role: 'GESTOR' | 'INTEGRADOR', orgId: string): Session {
  return {
    sessionId: 'sess-f6', userId: 'user-f6', organizationId: orgId,
    role, scope: role, email: 'f6@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeTx)),
}));

describe('Fatia 6 integrity (B3 & B4)', () => {
  it('B3: confirmHardwareReceipt no Gestor preserva fromOrgId do último despacho', async () => {
    const createMovements = vi.fn().mockResolvedValue({ count: 1 });
    activeTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([{
          id: 'eq-1', serialNumber: 'TOT-1', status: 'EM_TRANSITO_GESTOR',
          distributorOrgId: 'org-gestor', assignedOrgId: null, parentInventoryId: null,
          _count: { bundleComponents: 0 },
        }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([{ inventoryId: 'eq-1', requestId: 'req-1', fromOrgId: 'org-khroma' }]),
        createMany: createMovements,
      },
    };

    await confirmHardwareReceipt(makeSession('GESTOR', 'org-gestor'), ['TOT-1'], 'GESTOR');

    expect(createMovements).toHaveBeenCalledWith({
      data: [expect.objectContaining({ fromOrgId: 'org-khroma', toOrgId: 'org-gestor', requestId: 'req-1' })],
    });
  });

  it('B3: verifyAndAcceptKit preserva fromOrgId em despacho direto sem distributorOrgId', async () => {
    const createMovements = vi.fn().mockResolvedValue({ count: 2 });
    activeTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'kit-1', serialNumber: 'TOT-K', status: 'EM_TRANSITO_INTEGRADOR',
          distributorOrgId: null, assignedOrgId: 'org-integ',
          bundleComponents: [{ id: 'cam-1', serialNumber: 'CAM-1', status: 'EM_TRANSITO_INTEGRADOR', assignedOrgId: 'org-integ' }],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([{ inventoryId: 'kit-1', requestId: 'req-k', fromOrgId: 'org-khroma' }]),
        createMany: createMovements,
      },
    };

    await verifyAndAcceptKit(makeSession('INTEGRADOR', 'org-integ'), { parentSerial: 'TOT-K', scannedComponentSerials: ['CAM-1'] });

    expect(createMovements).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ inventoryId: 'kit-1', fromOrgId: 'org-khroma', requestId: 'req-k' }),
      ]),
    });
  });

  it('B4: returnHardwareToGestor estorna fulfillments de pedidos PENDENTE', async () => {
    const deleteManyFulfillments = vi.fn().mockResolvedValue({ count: 1 });
    activeTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'eq-2', serialNumber: 'TOT-2', status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null, distributorOrgId: 'org-gestor',
          assignedOrgId: 'org-integ', parentInventoryId: null, bundleComponents: [],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentRequestFulfillment: { deleteMany: deleteManyFulfillments },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };

    await returnHardwareToGestor(makeSession('GESTOR', 'org-gestor'), 'TOT-2');

    expect(deleteManyFulfillments).toHaveBeenCalledWith({
      where: { inventoryId: 'eq-2', request: { status: 'PENDENTE' } },
    });
  });
});

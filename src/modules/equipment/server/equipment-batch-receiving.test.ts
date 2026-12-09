import { describe, it, expect, vi } from 'vitest';
import { createEquipmentBatch } from './equipment-batch-management-service';
import { createOpenEquipmentBatch } from './open-batch-creation-service';
import type { Session } from '@/server/session';

function buildSuporteSession(): Session {
  return {
    sessionId: 'sess-suporte',
    userId: 'user-suporte',
    organizationId: 'org-suporte',
    role: 'SUPORTE',
    scope: 'SUPORTE',
    email: 'suporte@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Equipment Batch Receiving', () => {
  it('cria lote em aberto sem gerar pecas em estoque ainda', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'batch-open-1',
          code: 'LOT-OPEN-01',
          status: 'ABERTO',
          expectedQuantity: 60,
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildSuporteSession();
    const batch = await createOpenEquipmentBatch(session, {
      code: 'LOT-OPEN-01',
      supplierId: 'sup-1',
      productEntries: [
        { productId: 'prod-tot01', quantity: 12 },
        { productId: 'prod-cam01', quantity: 48 },
      ],
    });

    expect(batch.code).toBe('LOT-OPEN-01');
    expect(batch.status).toBe('ABERTO');
    expect(batch.expectedQuantity).toBe(60);
    expect(mockTx.equipmentBatch.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        code: 'LOT-OPEN-01',
        status: 'ABERTO',
        expectedQuantity: 60,
      }),
    });
  });

  it('cria lote com insercao parcial de seriais e status EM_RECEBIMENTO', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'batch-parc-1',
          code: 'LOT-PARC-01',
          status: 'EM_RECEBIMENTO',
          expectedQuantity: 4,
        }),
      },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([]),
        createMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
    };
    activeMockTx = mockTx;

    const session = buildSuporteSession();
    const batch = await createEquipmentBatch(session, {
      code: 'LOT-PARC-01',
      supplierId: 'sup-1',
      productEntries: [
        {
          productId: 'prod-tot01',
          quantity: 4,
          serialNumbers: ['TOT-01', 'TOT-02', '', '   '],
        },
      ],
    });

    expect(batch.code).toBe('LOT-PARC-01');
    expect(batch.status).toBe('EM_RECEBIMENTO');
    expect(batch.expectedQuantity).toBe(4);
    expect(mockTx.equipmentBatch.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        code: 'LOT-PARC-01',
        status: 'EM_RECEBIMENTO',
        expectedQuantity: 4,
      }),
    });
    expect(mockTx.equipmentInventory.createMany).toHaveBeenCalledWith({
      data: [
        {
          serialNumber: 'TOT-01',
          productId: 'prod-tot01',
          batchId: 'batch-parc-1',
          status: 'EM_ESTOQUE',
          createdBy: 'user-suporte',
        },
        {
          serialNumber: 'TOT-02',
          productId: 'prod-tot01',
          batchId: 'batch-parc-1',
          status: 'EM_ESTOQUE',
          createdBy: 'user-suporte',
        },
      ],
    });
  });
});

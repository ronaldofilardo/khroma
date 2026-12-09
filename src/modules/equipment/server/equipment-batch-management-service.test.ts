import { describe, it, expect, vi } from 'vitest';
import { createEquipmentBatch } from './equipment-batch-management-service';
import { dispatchCentralStockToDistributor } from './equipment-batch-dispatch-service';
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

describe('Equipment Batch Management Service', () => {
  it('cria lote com múltiplos produtos e seriais em estoque central', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'batch-1', code: 'LOT-2026-01' }),
      },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([]),
        createMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
    };
    activeMockTx = mockTx;

    const session = buildSuporteSession();
    const batch = await createEquipmentBatch(session, {
      code: 'LOT-2026-01',
      supplierId: 'sup-1',
      productEntries: [
        { productId: 'prod-tot01', quantity: 2, serialNumbers: ['TOT-01', 'TOT-02'] },
        { productId: 'prod-to02', quantity: 1, serialNumbers: ['IA-01'] },
      ],
    });

    expect(batch.code).toBe('LOT-2026-01');
    expect(mockTx.equipmentInventory.createMany).toHaveBeenCalledWith({
      data: [
        {
          serialNumber: 'TOT-01',
          productId: 'prod-tot01',
          batchId: 'batch-1',
          status: 'EM_ESTOQUE',
          createdBy: 'user-suporte',
        },
        {
          serialNumber: 'TOT-02',
          productId: 'prod-tot01',
          batchId: 'batch-1',
          status: 'EM_ESTOQUE',
          createdBy: 'user-suporte',
        },
        {
          serialNumber: 'IA-01',
          productId: 'prod-to02',
          batchId: 'batch-1',
          status: 'EM_ESTOQUE',
          createdBy: 'user-suporte',
        },
      ],
    });
  });

  it('despacha frações do estoque central para distribuidor', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({ id: 'dist-1', isDistributor: true }),
      },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'eq-1', serialNumber: 'TOT-01' },
          { id: 'eq-2', serialNumber: 'TOT-02' },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      equipmentMovement: {
        createMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
    };
    activeMockTx = mockTx;

    const session = buildSuporteSession();
    const result = await dispatchCentralStockToDistributor(session, {
      serialNumbers: ['TOT-01', 'TOT-02'],
      distributorOrgId: 'dist-1',
    });

    expect(result.count).toBe(2);
    expect(mockTx.equipmentMovement.createMany).toHaveBeenCalled();
  });
});

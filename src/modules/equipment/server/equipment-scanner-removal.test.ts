import { describe, expect, it, vi } from 'vitest';
import { removeScannedSerialFromBatch } from './equipment-scanner-remove-service';
import { scopeFromRole, type Session } from '@/server/session';

function buildEstoquistaSession(): Session {
  return {
    sessionId: 'sess-estoquista',
    userId: 'user-estoquista',
    organizationId: 'org-suporte',
    role: 'ESTOQUISTA',
    scope: scopeFromRole('ESTOQUISTA'),
    email: 'estoquista@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  setEquipmentBatchContext: vi.fn(),
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Equipment Scanner removal', () => {
  it('permite estorno e remoção de serial do lote', async () => {
    const mockTx = {
      equipmentInventory: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'batch-01',
          status: 'EM_RECEBIMENTO',
          purchaseOrderId: null,
          purchaseOrderLineId: null,
        }),
        update: vi.fn().mockResolvedValue({}),
      },
    };
    activeMockTx = mockTx;

    const session = buildEstoquistaSession();
    const result = await removeScannedSerialFromBatch(session, {
      batchId: 'batch-01',
      serialNumber: 'XT01-2026-0001',
    });

    expect(result.removedCount).toBe(1);
    expect(mockTx.equipmentBatch.update).toHaveBeenCalledWith({
      where: { id: 'batch-01' },
      data: { status: 'EM_RECEBIMENTO', updatedBy: 'user-estoquista' },
    });
  });
});

import { describe, it, expect, vi } from 'vitest';
import {
  scanEquipmentSerialToBatch,
  removeScannedSerialFromBatch,
} from './equipment-scanner-service';
import type { Session } from '@/server/session';

function buildEstoquistaSession(): Session {
  return {
    sessionId: 'sess-estoquista',
    userId: 'user-estoquista',
    organizationId: 'org-suporte',
    role: 'ESTOQUISTA',
    scope: 'SUPORTE',
    email: 'estoquista@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Equipment Scanner Service', () => {
  it('registra serial com sucesso e avança para EM_RECEBIMENTO', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'batch-01',
          status: 'ABERTO',
          expectedQuantity: 12,
          productId: 'prod-xt01',
          _count: { inventories: 0 },
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'inv-01',
          serialNumber: 'XT01-2026-0001',
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildEstoquistaSession();
    const result = await scanEquipmentSerialToBatch(session, {
      batchId: 'batch-01',
      rawSerial: 'XT01-2026-0001',
    });

    expect(result.serialNumber).toBe('XT01-2026-0001');
    expect(result.registeredCount).toBe(1);
    expect(result.isCompleted).toBe(false);
    expect(mockTx.equipmentBatch.update).toHaveBeenCalledWith({
      where: { id: 'batch-01' },
      data: { status: 'EM_RECEBIMENTO', updatedBy: 'user-estoquista' },
    });
  });

  it('conclui lote automaticamente ao atingir a quantidade esperada', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'batch-01',
          status: 'EM_RECEBIMENTO',
          expectedQuantity: 2,
          productId: 'prod-xt01',
          _count: { inventories: 1 },
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'inv-02',
          serialNumber: 'XT01-2026-0002',
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildEstoquistaSession();
    const result = await scanEquipmentSerialToBatch(session, {
      batchId: 'batch-01',
      rawSerial: 'XT01-2026-0002',
    });

    expect(result.registeredCount).toBe(2);
    expect(result.isCompleted).toBe(true);
    expect(mockTx.equipmentBatch.update).toHaveBeenCalledWith({
      where: { id: 'batch-01' },
      data: { status: 'CONCLUIDO', updatedBy: 'user-estoquista' },
    });
  });

  it('rejeita serial já bipado no mesmo lote', async () => {
    const mockTx = {
      equipmentBatch: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'batch-01',
          status: 'EM_RECEBIMENTO',
          expectedQuantity: 5,
          productId: 'prod-xt01',
          _count: { inventories: 1 },
        }),
      },
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'inv-prev',
          batchId: 'batch-01',
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildEstoquistaSession();
    await expect(
      scanEquipmentSerialToBatch(session, {
        batchId: 'batch-01',
        rawSerial: 'XT01-2026-0001',
      }),
    ).rejects.toThrow('já foi registrado neste lote');
  });

  it('permite estorno e remoção de serial do lote', async () => {
    const mockTx = {
      equipmentInventory: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      equipmentBatch: {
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

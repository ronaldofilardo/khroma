import { describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { scanEquipmentSerialsAtomically } from './equipment-scanner-batch-service';

const persistMock = vi.hoisted(() => vi.fn());
const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    $queryRaw: vi.fn(),
    equipmentBatch: { findUnique: vi.fn() },
    equipmentInventory: { findUnique: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  setEquipmentBatchContext: vi.fn(),
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('./equipment-scanner-persist', () => ({ persistScannedInventoryAndProgress: persistMock }));

const ESTOQUISTA: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'ESTOQUISTA', scope: scopeFromRole('ESTOQUISTA'), email: 'e@khroma.com', expiresAt: new Date(),
};

const BASE_BATCH = {
  id: 'b-1', status: 'ABERTO', expectedQuantity: 5, productId: 'p-1', _count: { inventories: 0 },
};

describe('scanEquipmentSerialsAtomically', () => {
  it('rejeita quando lote não existe', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce(null);
    await expect(scanEquipmentSerialsAtomically(ESTOQUISTA, 'b-1', [{ serialNumber: 'SN-1' }])).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('rejeita serial repetido na própria lista', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce(BASE_BATCH);
    mockTx.equipmentInventory.findUnique.mockResolvedValueOnce(null);
    persistMock.mockResolvedValueOnce({ registeredCount: 1, isCompleted: false });
    await expect(
      scanEquipmentSerialsAtomically(ESTOQUISTA, 'b-1', [{ serialNumber: 'SN-1' }, { serialNumber: 'SN-1' }]),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('rejeita serial já existente no banco', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce(BASE_BATCH);
    mockTx.equipmentInventory.findUnique.mockResolvedValueOnce({ id: 'inv-1', batchId: 'b-1' });
    await expect(
      scanEquipmentSerialsAtomically(ESTOQUISTA, 'b-1', [{ serialNumber: 'SN-1' }]),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('persiste múltiplos seriais em sequência na mesma transação', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce(BASE_BATCH);
    mockTx.equipmentInventory.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    persistMock
      .mockResolvedValueOnce({ registeredCount: 1, isCompleted: false })
      .mockResolvedValueOnce({ registeredCount: 2, isCompleted: false });

    const result = await scanEquipmentSerialsAtomically(ESTOQUISTA, 'b-1', [
      { serialNumber: 'SN-1' }, { serialNumber: 'SN-2' },
    ]);
    expect(result).toEqual({ addedCount: 2 });
    expect(persistMock).toHaveBeenCalledTimes(2);
  });
});

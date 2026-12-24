import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mockTx = {
  equipmentBatch: { findUnique: vi.fn(), create: vi.fn() },
  equipmentInventory: { findMany: vi.fn(), createMany: vi.fn() },
  equipmentMovement: { createMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({ recordMovements: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./equipment-movement-ledger', () => ({ recordEquipmentMovements: mocks.recordMovements }));

import { createEquipmentBatch } from './equipment-batch-management-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1',
  organizationId: 'org-1',
  email: 's@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

describe('createEquipmentBatch extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.equipmentBatch.findUnique.mockResolvedValue(null);
    mockTx.equipmentBatch.create.mockResolvedValue({ id: 'batch-1', code: 'L-1' });
    mockTx.equipmentInventory.findMany.mockResolvedValue([]);
    mockTx.equipmentInventory.createMany.mockResolvedValue({ count: 1 });
  });

  it('rejeita lote com código já existente', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce({ id: 'existing' });
    await expect(
      createEquipmentBatch(session, {
        code: 'L-1',
        supplierId: 'sup-1',
        productEntries: [{ productId: 'p-1', quantity: 1, serialNumbers: [] }],
      }),
    ).rejects.toThrow('já existe');
  });

  it('rejeita seriais duplicados no mesmo payload ou já cadastrados no banco', async () => {
    await expect(
      createEquipmentBatch(session, {
        code: 'L-2',
        supplierId: 'sup-1',
        productEntries: [{ productId: 'p-1', quantity: 2, serialNumbers: ['SN-1', 'sn-1'] }],
      }),
    ).rejects.toThrow('duplicado');

    mockTx.equipmentInventory.findMany.mockResolvedValueOnce([{ serialNumber: 'SN-9' }]);
    await expect(
      createEquipmentBatch(session, {
        code: 'L-3',
        supplierId: 'sup-1',
        productEntries: [{ productId: 'p-1', quantity: 1, serialNumbers: ['SN-9'] }],
      }),
    ).rejects.toThrow('SN-9');
  });

  it('cria lote ABERTO sem seriais e CONCLUIDO com todos os seriais preenchidos', async () => {
    await createEquipmentBatch(session, {
      code: 'L-4',
      supplierId: 'sup-1',
      productEntries: [{ productId: 'p-1', quantity: 2, serialNumbers: [] }],
    });
    expect(mockTx.equipmentBatch.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'ABERTO' }) }),
    );

    mockTx.equipmentInventory.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'inv-1' }]);
    await createEquipmentBatch(session, {
      code: 'L-5',
      supplierId: 'sup-1',
      productEntries: [{ productId: 'p-1', quantity: 1, serialNumbers: ['SN-10'] }],
    });
    expect(mockTx.equipmentBatch.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'CONCLUIDO' }) }),
    );
    expect(mocks.recordMovements).toHaveBeenCalledTimes(1);
  });
});

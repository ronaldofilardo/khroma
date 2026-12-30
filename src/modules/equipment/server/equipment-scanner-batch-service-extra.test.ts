import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  equipmentBatch: { findUnique: vi.fn() },
  equipmentInventory: { findUnique: vi.fn() },
  $queryRaw: vi.fn(),
};

const mocks = vi.hoisted(() => ({ persistScanned: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  setEquipmentBatchContext: vi.fn(),
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('./equipment-scanner-persist', () => ({ persistScannedInventoryAndProgress: mocks.persistScanned }));

import { scanEquipmentSerialsAtomically } from './equipment-scanner-batch-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 'e@khroma.local', role: 'ESTOQUISTA', scope: scopeFromRole('ESTOQUISTA'),
};

describe('scanEquipmentSerialsAtomically extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.equipmentBatch.findUnique.mockResolvedValue({
      id: 'b-1', status: 'EM_RECEBIMENTO', expectedQuantity: 3, productId: 'p-1', _count: { inventories: 0 },
    });
    mockTx.equipmentInventory.findUnique.mockResolvedValue(null);
    mocks.persistScanned.mockResolvedValue({ registeredCount: 1, isCompleted: false });
  });

  it('lança NotFoundError para lote ausente e ValidationError para serial inválido', async () => {
    mockTx.equipmentBatch.findUnique.mockResolvedValueOnce(null);
    await expect(scanEquipmentSerialsAtomically(session, 'b-1', [])).rejects.toThrow(NotFoundError);

    await expect(
      scanEquipmentSerialsAtomically(session, 'b-1', [{ serialNumber: '   ' }]),
    ).rejects.toThrow(ValidationError);
  });

  it('rejeita serial repetido na lista e serial já cadastrado neste ou em outro lote', async () => {
    await expect(
      scanEquipmentSerialsAtomically(session, 'b-1', [{ serialNumber: 'SN-1' }, { serialNumber: 'SN-1' }]),
    ).rejects.toThrow(ConflictError);

    mockTx.equipmentInventory.findUnique.mockResolvedValueOnce({ id: 'i-1', batchId: 'b-1' });
    await expect(
      scanEquipmentSerialsAtomically(session, 'b-1', [{ serialNumber: 'SN-2' }]),
    ).rejects.toThrow('neste lote');

    mockTx.equipmentInventory.findUnique.mockResolvedValueOnce({ id: 'i-2', batchId: 'b-other' });
    await expect(
      scanEquipmentSerialsAtomically(session, 'b-1', [{ serialNumber: 'SN-3' }]),
    ).rejects.toThrow('no sistema');
  });

  it('conclui lote quando último serial atinge quantidade esperada', async () => {
    mocks.persistScanned.mockResolvedValueOnce({ registeredCount: 3, isCompleted: true });
    const res = await scanEquipmentSerialsAtomically(session, 'b-1', [{ serialNumber: 'SN-10' }]);
    expect(res).toEqual({ addedCount: 1 });
  });
});

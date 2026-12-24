import { describe, expect, it, vi } from 'vitest';
import { removeSerialAction, scanSerialAction } from './stock-scanner-actions';

const authMock = vi.hoisted(() => vi.fn().mockResolvedValue({ userId: 'u-1', role: 'ESTOQUISTA' }));
const scanMock = vi.hoisted(() => vi.fn());
const removeMock = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: authMock }));
vi.mock('./equipment-scanner-service', () => ({ scanEquipmentSerialToBatch: scanMock }));
vi.mock('./equipment-scanner-remove-service', () => ({ removeScannedSerialFromBatch: removeMock }));

describe('stock-scanner-actions', () => {
  it('scanSerialAction valida campos obrigatórios, sucesso com/sem alocação e erro', async () => {
    expect((await scanSerialAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);

    const fd = new FormData();
    fd.append('batchId', 'b-1');
    fd.append('rawSerial', 'SN-1');

    scanMock.mockResolvedValueOnce({ serialNumber: 'SN-1', registeredCount: 1, expectedQuantity: 5, allocation: { destinationLabel: 'Dist' } });
    expect((await scanSerialAction({ ok: false, message: '' }, fd)).message).toContain('Dist');

    scanMock.mockResolvedValueOnce({ serialNumber: 'SN-1', registeredCount: 2, expectedQuantity: 5, allocation: null });
    expect((await scanSerialAction({ ok: false, message: '' }, fd)).ok).toBe(true);

    scanMock.mockRejectedValueOnce(new Error('Falha'));
    expect((await scanSerialAction({ ok: false, message: '' }, fd)).ok).toBe(false);
  });

  it('removeSerialAction valida obrigatórios, removedCount zero, sucesso e erro', async () => {
    expect((await removeSerialAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);

    const fd = new FormData();
    fd.append('batchId', 'b-1');
    fd.append('serialNumber', 'SN-1');

    removeMock.mockResolvedValueOnce({ removedCount: 0 });
    expect((await removeSerialAction({ ok: false, message: '' }, fd)).ok).toBe(false);

    removeMock.mockResolvedValueOnce({ removedCount: 1 });
    expect((await removeSerialAction({ ok: false, message: '' }, fd)).ok).toBe(true);

    removeMock.mockRejectedValueOnce(new Error('Erro'));
    expect((await removeSerialAction({ ok: false, message: '' }, fd)).ok).toBe(false);
  });
});

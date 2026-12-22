import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addSerialsToBatchAction } from './batch-serial-entry-actions';

const scanMock = vi.hoisted(() => vi.fn());
const authMock = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: authMock }));
vi.mock('./equipment-scanner-service', () => ({ scanEquipmentSerialToBatch: scanMock }));

const BATCH_ID = '11111111-1111-4111-8111-111111111111';
const PROD_CAM = '22222222-2222-4222-8222-222222222222';
const PROD_TOTEM = '33333333-3333-4333-8333-333333333333';

describe('addSerialsToBatchAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ userId: 'user-1', role: 'SUPORTE', organizationId: 'org-1', scope: 'SUPORTE' });
    scanMock.mockResolvedValue({ inventoryId: 'inv-1', serialNumber: 'SN-OK' });
  });

  it('envia cada serial com seu productId especifico via serialEntriesJson', async () => {
    const formData = new FormData();
    formData.append('batchId', BATCH_ID);
    formData.append('serialEntriesJson', JSON.stringify([
      { serialNumber: 'SN-CAM-1', productId: PROD_CAM },
      { serialNumber: 'SN-TOT-1', productId: PROD_TOTEM },
    ]));

    const result = await addSerialsToBatchAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(true);
    expect(scanMock).toHaveBeenNthCalledWith(1, expect.anything(), { batchId: BATCH_ID, rawSerial: 'SN-CAM-1', productId: PROD_CAM });
    expect(scanMock).toHaveBeenNthCalledWith(2, expect.anything(), { batchId: BATCH_ID, rawSerial: 'SN-TOT-1', productId: PROD_TOTEM });
  });

  it('rejeita serialEntriesJson quando algum serial nao tem productId UUID valido', async () => {
    const formData = new FormData();
    formData.append('batchId', BATCH_ID);
    formData.append('serialEntriesJson', JSON.stringify([
      { serialNumber: 'SN-CAM-1', productId: '' },
    ]));

    const result = await addSerialsToBatchAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.message).toContain('produto válido');
    expect(scanMock).not.toHaveBeenCalled();
  });

  it('mantem retrocompatibilidade com serialsText e productId padrao', async () => {
    const formData = new FormData();
    formData.append('batchId', BATCH_ID);
    formData.append('productId', PROD_CAM);
    formData.append('serialsText', 'SN-01\nSN-02');

    const result = await addSerialsToBatchAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(true);
    expect(scanMock).toHaveBeenCalledTimes(2);
    expect(scanMock).toHaveBeenNthCalledWith(1, expect.anything(), { batchId: BATCH_ID, rawSerial: 'SN-01', productId: PROD_CAM });
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  revalidate: vi.fn(),
  parseSingle: vi.fn(),
  parseBatch: vi.fn(),
  fulfillSingle: vi.fn(),
  fulfillBatch: vi.fn(),
  formatError: vi.fn((err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('../equipment-dispatch-schemas', () => ({
  parseSingleDispatchFormData: mocks.parseSingle,
  parseBatchDispatchFormData: mocks.parseBatch,
}));
vi.mock('./equipment-suporte-dispatch-service', () => ({ fulfillSuporteEquipmentRequest: mocks.fulfillSingle }));
vi.mock('./equipment-suporte-batch-dispatch-service', () => ({ fulfillSuporteRequestsBatch: mocks.fulfillBatch }));
vi.mock('./equipment-action-error', () => ({ formatEquipmentActionError: mocks.formatError }));

import { fulfillSuporteRequestAction, fulfillSuporteRequestsBatchAction } from './suporte-dispatch-action';

describe('suporte-dispatch-action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'SUPORTE' });
    mocks.parseSingle.mockReturnValue({ requestId: 'r-1' });
    mocks.parseBatch.mockReturnValue({ entries: [], transportInvoiceNumber: 'NF-1' });
  });

  it('despacha pedido único (parcial, total e erro)', async () => {
    mocks.fulfillSingle.mockResolvedValueOnce({ toStatus: 'EM_TRANSITO_GESTOR', isPartial: true, remainingQuantity: 2, count: 1 });
    expect((await fulfillSuporteRequestAction({ ok: false, message: '' }, new FormData())).message).toContain('Saldo restante: 2');

    mocks.fulfillSingle.mockResolvedValueOnce({ toStatus: 'EM_TRANSITO_INTEGRADOR', isPartial: false, remainingQuantity: 0, count: 3 });
    expect((await fulfillSuporteRequestAction({ ok: false, message: '' }, new FormData())).message).toContain('Integrador');

    mocks.fulfillSingle.mockRejectedValueOnce(new Error('erro unico'));
    expect(await fulfillSuporteRequestAction({ ok: false, message: '' }, new FormData())).toEqual({ ok: false, message: 'erro unico' });
  });

  it('despacha lote (falha total, parcial, sucesso total e exceção)', async () => {
    mocks.fulfillBatch.mockResolvedValueOnce({ succeeded: [], failed: [{ reason: 'sem estoque' }] });
    expect((await fulfillSuporteRequestsBatchAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);

    mocks.fulfillBatch.mockResolvedValueOnce({ succeeded: [{ count: 2 }], failed: [{ reason: 'duplicado' }] });
    expect((await fulfillSuporteRequestsBatchAction({ ok: false, message: '' }, new FormData())).message).toContain('Lote parcial');

    mocks.fulfillBatch.mockResolvedValueOnce({ succeeded: [{ count: 2 }], failed: [] });
    expect((await fulfillSuporteRequestsBatchAction({ ok: false, message: '' }, new FormData())).ok).toBe(true);

    mocks.fulfillBatch.mockRejectedValueOnce(new Error('erro lote'));
    expect(await fulfillSuporteRequestsBatchAction({ ok: false, message: '' }, new FormData())).toEqual({ ok: false, message: 'erro lote' });
  });
});

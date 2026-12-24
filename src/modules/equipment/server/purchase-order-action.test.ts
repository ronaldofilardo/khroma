import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  revalidate: vi.fn(),
  createPo: vi.fn(),
  markSent: vi.fn(),
  cancelPo: vi.fn(),
  createBatch: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/lib/error-translator', () => ({
  translateErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'erro'),
}));
vi.mock('./purchase-order-create-service', () => ({ createPurchaseOrder: mocks.createPo }));
vi.mock('./purchase-order-status-service', () => ({
  markPurchaseOrderSent: mocks.markSent,
  cancelPurchaseOrder: mocks.cancelPo,
}));
vi.mock('./purchase-order-batch-service', () => ({ createBatchForPurchaseOrderLine: mocks.createBatch }));

import {
  cancelPurchaseOrderAction,
  createBatchFromPoLineAction,
  createPurchaseOrderAction,
  markPurchaseOrderSentAction,
} from './purchase-order-action';

const validUuid = '11111111-1111-4111-8111-111111111111';

describe('purchase-order-action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'SUPORTE' });
    mocks.createPo.mockResolvedValue({ id: 'po-1', code: 'PO-1' });
    mocks.markSent.mockResolvedValue({ id: 'po-1', status: 'ENVIADO' });
    mocks.cancelPo.mockResolvedValue({ id: 'po-1', status: 'CANCELADO' });
    mocks.createBatch.mockResolvedValue({ id: 'b-1', code: 'B-1' });
  });

  it('valida UUIDs e executa ações com sucesso', async () => {
    expect((await createPurchaseOrderAction({ supplierId: validUuid, lines: [] })).ok).toBe(true);
    expect((await markPurchaseOrderSentAction('bad')).ok).toBe(false);
    expect((await markPurchaseOrderSentAction(validUuid)).ok).toBe(true);
    expect((await cancelPurchaseOrderAction('bad')).ok).toBe(false);
    expect((await cancelPurchaseOrderAction(validUuid)).ok).toBe(true);
    expect((await createBatchFromPoLineAction('bad')).ok).toBe(false);
    expect((await createBatchFromPoLineAction(validUuid, 'NF-1')).ok).toBe(true);
  });

  it('trata exceções em todas as ações', async () => {
    mocks.authenticate.mockRejectedValueOnce(new Error('e1'));
    expect(await createPurchaseOrderAction({ supplierId: validUuid, lines: [] })).toEqual({ ok: false, message: 'e1' });
    mocks.authenticate.mockRejectedValueOnce(new Error('e2'));
    expect(await markPurchaseOrderSentAction(validUuid)).toEqual({ ok: false, message: 'e2' });
    mocks.authenticate.mockRejectedValueOnce(new Error('e3'));
    expect(await cancelPurchaseOrderAction(validUuid)).toEqual({ ok: false, message: 'e3' });
    mocks.authenticate.mockRejectedValueOnce(new Error('e4'));
    expect(await createBatchFromPoLineAction(validUuid)).toEqual({ ok: false, message: 'e4' });
  });
});

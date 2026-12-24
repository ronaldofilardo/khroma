import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import {
  cancelPurchaseOrder,
  markPurchaseOrderSent,
  updateAllocationPriority,
} from './purchase-order-status-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    purchaseOrder: { findFirst: vi.fn(), update: vi.fn() },
    demandAllocation: { updateMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('purchase-order-status-service', () => {
  it('markPurchaseOrderSent valida ausente, status e sucesso', async () => {
    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce(null);
    await expect(markPurchaseOrderSent(SUPORTE, 'po-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'ENVIADO' });
    await expect(markPurchaseOrderSent(SUPORTE, 'po-1')).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'RASCUNHO' });
    mockTx.purchaseOrder.update.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'ENVIADO', sentAt: new Date() });
    expect((await markPurchaseOrderSent(SUPORTE, 'po-1')).status).toBe('ENVIADO');
  });

  it('cancelPurchaseOrder valida ausente, status final, recebidos e sucesso', async () => {
    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce(null);
    await expect(cancelPurchaseOrder(SUPORTE, 'po-1')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'RECEBIDO', lines: [] });
    await expect(cancelPurchaseOrder(SUPORTE, 'po-1')).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'ENVIADO', lines: [{ id: 'l-1', receivedQuantity: 1 }] });
    await expect(cancelPurchaseOrder(SUPORTE, 'po-1')).rejects.toMatchObject({ code: 'CONFLICT' });

    mockTx.purchaseOrder.findFirst.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'ENVIADO', lines: [{ id: 'l-1', receivedQuantity: 0 }] });
    mockTx.purchaseOrder.update.mockResolvedValueOnce({ id: 'po-1', code: 'PO-1', status: 'CANCELADO' });
    expect((await cancelPurchaseOrder(SUPORTE, 'po-1')).status).toBe('CANCELADO');
  });

  it('updateAllocationPriority limita faixa e lança 404 quando não encontra', async () => {
    mockTx.demandAllocation.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(updateAllocationPriority(SUPORTE, 'a-1', 5)).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.demandAllocation.updateMany.mockResolvedValueOnce({ count: 1 });
    expect(await updateAllocationPriority(SUPORTE, 'a-1', 5000)).toEqual({ id: 'a-1', priorityRank: 1000 });
  });
});

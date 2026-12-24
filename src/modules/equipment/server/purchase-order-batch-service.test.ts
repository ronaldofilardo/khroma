import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError } from '@/server/errors';

const mockTx = {
  purchaseOrderLine: { findUnique: vi.fn() },
  equipmentBatch: { create: vi.fn() },
};

const mocks = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { createBatchForPurchaseOrderLine } from './purchase-order-batch-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('createBatchForPurchaseOrderLine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.equipmentBatch.create.mockResolvedValue({
      id: 'b-1', code: 'PO-1-C1-ABCD', expectedQuantity: 3, purchaseOrderId: 'po-1', purchaseOrderLineId: 'l-1',
    });
  });

  it('rejeita linha inexistente, pedido deletado ou cancelado', async () => {
    mockTx.purchaseOrderLine.findUnique.mockResolvedValueOnce(null);
    await expect(createBatchForPurchaseOrderLine(session, { purchaseOrderLineId: 'l-1' })).rejects.toThrow(NotFoundError);

    mockTx.purchaseOrderLine.findUnique.mockResolvedValueOnce({
      purchaseOrder: { deletedAt: new Date(), status: 'ABERTO' },
    });
    await expect(createBatchForPurchaseOrderLine(session, { purchaseOrderLineId: 'l-1' })).rejects.toThrow(NotFoundError);

    mockTx.purchaseOrderLine.findUnique.mockResolvedValueOnce({
      purchaseOrder: { deletedAt: null, status: 'CANCELADO' },
    });
    await expect(createBatchForPurchaseOrderLine(session, { purchaseOrderLineId: 'l-1' })).rejects.toThrow(ConflictError);
  });

  it('cria lote com e sem NF de fornecedor e registra auditoria', async () => {
    mockTx.purchaseOrderLine.findUnique.mockResolvedValue({
      id: 'l-1', quantity: 5, receivedQuantity: 2, productId: 'p-1',
      product: { code: 'CAM1', name: 'Cam' },
      purchaseOrder: { id: 'po-1', code: 'PO-1', supplierId: 'sup-1', status: 'ENVIADO', deletedAt: null },
    });

    const batch = await createBatchForPurchaseOrderLine(session, {
      purchaseOrderLineId: 'l-1', supplierInvoiceNumber: ' NF-10 ',
    });
    expect(batch.id).toBe('b-1');
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);

    await createBatchForPurchaseOrderLine(session, { purchaseOrderLineId: 'l-1' });
    expect(mockTx.equipmentBatch.create).toHaveBeenCalledTimes(2);
  });
});

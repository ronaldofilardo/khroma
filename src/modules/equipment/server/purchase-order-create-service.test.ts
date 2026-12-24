import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';

const mockTx = {
  responsibleCompany: { findFirst: vi.fn() },
  equipmentRequest: { findMany: vi.fn() },
  purchaseOrder: { create: vi.fn() },
  demandAllocation: { createMany: vi.fn() },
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

import { createPurchaseOrder } from './purchase-order-create-service';

const supplierId = '11111111-1111-4111-8111-111111111111';
const productId = '22222222-2222-4222-8222-222222222222';
const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('createPurchaseOrder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.responsibleCompany.findFirst.mockResolvedValue({ id: supplierId, name: 'Forn' });
    mockTx.purchaseOrder.create.mockResolvedValue({
      id: 'po-1', code: 'PO-2026-ABC', status: 'RASCUNHO', lines: [{ id: 'l-1', productId, quantity: 3 }],
    });
    mockTx.demandAllocation.createMany.mockResolvedValue({ count: 2 });
  });

  it('valida payload e fornecedor inativo/inexistente', async () => {
    await expect(createPurchaseOrder(session, { supplierId: 'bad', lines: [] })).rejects.toThrow(ValidationError);

    mockTx.responsibleCompany.findFirst.mockResolvedValueOnce(null);
    await expect(
      createPurchaseOrder(session, { supplierId, lines: [{ productId, quantity: 2 }] }),
    ).rejects.toThrow(ValidationError);
  });

  it('cria pedido com alocação FIFO de demanda pendente e sem demanda', async () => {
    mockTx.equipmentRequest.findMany.mockResolvedValueOnce([
      { id: 'r-1', productId, quantity: 2, createdAt: new Date(), _count: { fulfillments: 0 }, demandAllocations: [] },
    ]);
    const res = await createPurchaseOrder(session, {
      supplierId, notes: 'Urgente', lines: [{ productId, quantity: 3 }],
    });
    expect(res.id).toBe('po-1');
    expect(mockTx.demandAllocation.createMany).toHaveBeenCalledTimes(1);

    mockTx.equipmentRequest.findMany.mockResolvedValueOnce([]);
    await createPurchaseOrder(session, { supplierId, lines: [{ productId, quantity: 3 }] });
    expect(mocks.recordAudit).toHaveBeenCalledTimes(2);
  });
});

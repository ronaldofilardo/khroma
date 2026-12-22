import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Session } from '@/server/session';
import { buildScanAllocationFeedback } from './demand-allocation-feedback';
import { assertInventoriesNotReservedForOtherRequest } from './demand-allocation-dispatch';
import { queryPurchaseOrderForSupplierExportTx } from './purchase-order-repository';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-1',
    role, scope: 'SUPORTE', email: 'user@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

const TARGET_REQ = {
  requestCode: 'REQ-4042',
  requesterOrg: { name: 'Integrador Alfa', isDistributor: false, manager: { name: 'Gestor Sul' } },
  consumerAccount: { name: 'Condominio Horizonte' },
  originRequest: null,
};

describe('continuous flow PII protection & secrecy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('mostra destino completo apenas para SUPORTE no scanner', () => {
    const feedback = buildScanAllocationFeedback(buildSession('SUPORTE'), 'alloc-1', TARGET_REQ);
    expect(feedback.destinationLabel).toContain('Gestor Sul');
    expect(feedback.destinationLabel).toContain('Integrador Alfa');
    expect(feedback.destinationLabel).toContain('Condominio Horizonte');
  });

  it('oculta PII de gestor, integrador e cliente para ESTOQUISTA no scanner', () => {
    const feedback = buildScanAllocationFeedback(buildSession('ESTOQUISTA'), 'alloc-1', TARGET_REQ);
    expect(feedback.destinationLabel).toContain('REQ-4042');
    expect(feedback.destinationLabel).not.toContain('Gestor Sul');
    expect(feedback.destinationLabel).not.toContain('Integrador Alfa');
    expect(feedback.destinationLabel).not.toContain('Condominio Horizonte');
  });

  it('bloqueia despacho de serial reservado para outro pedido', async () => {
    const tx = {
      demandAllocation: {
        findMany: vi.fn().mockResolvedValue([
          { inventoryId: 'inv-1', equipmentRequestId: 'req-dono', equipmentRequest: { requestCode: 'REQ-7777' } },
        ]),
      },
    };
    await expect(
      assertInventoriesNotReservedForOtherRequest(tx as never, ['inv-1'], 'req-outro'),
    ).rejects.toThrow('REQ-7777');
  });

  it('exportacao ao fornecedor nunca seleciona reservas, pedidos ou clientes', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      code: 'PO-2026-0001',
      createdAt: new Date('2026-12-21T00:00:00Z'),
      notes: null,
      supplier: { name: 'Fornecedor X' },
      lines: [{ quantity: 5, product: { code: 'KME-0205', name: 'Camera IP 2MP' } }],
    });
    const tx = { purchaseOrder: { findFirst } };

    const result = await queryPurchaseOrderForSupplierExportTx(tx as never, 'po-1');
    const serialized = JSON.stringify(result);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.not.objectContaining({ allocations: expect.anything(), demandAllocations: expect.anything() }),
    }));
    expect(serialized).not.toContain('equipmentRequest');
    expect(serialized).not.toContain('consumerAccount');
  });
});

import { describe, it, expect, vi } from 'vitest';
import { fulfillSuporteEquipmentRequest } from './equipment-suporte-dispatch-service';
import type { Session } from '@/server/session';

function buildSuporteSession(): Session {
  return {
    sessionId: 'sess-sup', userId: 'user-sup', organizationId: 'org-suporte',
    role: 'SUPORTE', scope: 'SUPORTE', email: 'suporte@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

function buildMockTx(overrides: {
  quantity?: number; fulfilled?: number; isDistributor?: boolean;
  isKit?: boolean; originRequestId?: string | null; matchedIds?: string[];
}) {
  const cfg = { quantity: 1, fulfilled: 0, isDistributor: false, isKit: false, originRequestId: null as string | null, matchedIds: ['inv-1'], ...overrides };
  const matched = cfg.matchedIds.map((id, idx) => ({ id, serialNumber: `SN-0${idx + 1}` }));
  return {
    equipmentRequest: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'req-sup-1', destination: 'SUPORTE_CENTRAL', status: 'PENDENTE', productId: 'prod-1',
        quantity: cfg.quantity, requesterOrgId: 'org-req-1', isKit: cfg.isKit,
        originRequestId: cfg.originRequestId, responseNotes: null,
        requesterOrg: { id: 'org-req-1', isDistributor: cfg.isDistributor, deletedAt: null },
        _count: { fulfillments: cfg.fulfilled },
      }),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    equipmentInventory: {
      findMany: vi.fn().mockResolvedValue(matched),
      updateMany: vi.fn().mockResolvedValue({ count: matched.length }),
    },
    equipmentRequestFulfillment: { createMany: vi.fn().mockResolvedValue({ count: matched.length }) },
    equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: matched.length }) },
  };
}

describe('fulfillSuporteEquipmentRequest', () => {
  it('despacha para Gestor Distribuidor e anota originRequestId mantendo ENCAMINHADO_SUPORTE', async () => {
    const tx = buildMockTx({ quantity: 2, isDistributor: true, originRequestId: 'req-orig-1', matchedIds: ['inv-1', 'inv-2'] });
    currentMockTx = tx;

    const result = await fulfillSuporteEquipmentRequest(buildSuporteSession(), {
      requestId: 'req-sup-1',
      serialNumbers: ['SN-01', 'SN-02'],
    });

    expect(result.toStatus).toBe('EM_TRANSITO_GESTOR');
    expect(result.isPartial).toBe(false);
    expect(tx.equipmentRequestFulfillment.createMany).toHaveBeenCalled();
    expect(tx.equipmentMovement.createMany).toHaveBeenCalled();
    expect(tx.equipmentRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req-orig-1', status: 'ENCAMINHADO_SUPORTE' },
        data: expect.objectContaining({ responseNotes: expect.stringContaining('aguardando recebimento físico') }),
      }),
    );
  });

  it('despacha diretamente para Integrador sem distribuidor em EM_TRANSITO_INTEGRADOR', async () => {
    const tx = buildMockTx({ quantity: 1, isDistributor: false, matchedIds: ['inv-1'] });
    currentMockTx = tx;

    const result = await fulfillSuporteEquipmentRequest(buildSuporteSession(), {
      requestId: 'req-sup-1',
      serialNumbers: ['SN-01'],
    });

    expect(result.toStatus).toBe('EM_TRANSITO_INTEGRADOR');
    expect(tx.equipmentInventory.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ assignedOrgId: 'org-req-1', status: 'EM_TRANSITO_INTEGRADOR' }),
      }),
    );
  });

  it('mantem PENDENTE e preserva quantity original em despacho parcial', async () => {
    const tx = buildMockTx({ quantity: 3, fulfilled: 1, isDistributor: false, matchedIds: ['inv-2'] });
    currentMockTx = tx;

    const result = await fulfillSuporteEquipmentRequest(buildSuporteSession(), {
      requestId: 'req-sup-1',
      serialNumbers: ['SN-02'],
    });

    expect(result.isPartial).toBe(true);
    expect(result.remainingQuantity).toBe(1);
    expect(tx.equipmentRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'PENDENTE', resolvedAt: null }),
      }),
    );
  });

  it('rejeita excesso de despacho, pedido kit e serial indisponivel', async () => {
    currentMockTx = buildMockTx({ quantity: 2, fulfilled: 1 });
    await expect(
      fulfillSuporteEquipmentRequest(buildSuporteSession(), { requestId: 'req-sup-1', serialNumbers: ['SN-01', 'SN-02'] }),
    ).rejects.toThrow('no máximo 1');

    currentMockTx = buildMockTx({ isKit: true });
    await expect(
      fulfillSuporteEquipmentRequest(buildSuporteSession(), { requestId: 'req-sup-1', serialNumbers: ['SN-01'] }),
    ).rejects.toThrow('kit');

    currentMockTx = buildMockTx({ quantity: 2, matchedIds: ['inv-1'] });
    await expect(
      fulfillSuporteEquipmentRequest(buildSuporteSession(), { requestId: 'req-sup-1', serialNumbers: ['SN-01', 'SN-99'] }),
    ).rejects.toThrow('EM_ESTOQUE');
  });
});

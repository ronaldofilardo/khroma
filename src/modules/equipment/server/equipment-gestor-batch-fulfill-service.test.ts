import { describe, expect, it, vi } from 'vitest';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { dispatchKitGroupFromGestor } from './equipment-gestor-batch-fulfill-service';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-gestor-1',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('dispatchKitGroupFromGestor', () => {
  it('rejeita serial repetido entre pedidos do mesmo kit antes de abrir transação', async () => {
    await expect(
      dispatchKitGroupFromGestor(buildGestorSession(), {
        integratorOrgId: 'org-int-1',
        entries: [
          { requestId: 'req-1', serialNumbers: ['SN-DUP'] },
          { requestId: 'req-2', serialNumbers: ['SN-DUP'] },
        ],
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('despacha múltiplos pedidos com uma única NF de remessa em transação única', async () => {
    const docCreate = vi.fn().mockResolvedValue({ id: 'doc-1' });
    const invUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const reqUpdate = vi.fn().mockResolvedValue({});
    const reqFindUnique = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'req-1', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor-1',
        requesterOrgId: 'org-int-1', productId: 'prod-tot', quantity: 1, isKit: false,
        status: 'PENDENTE', responseNotes: null, _count: { fulfillments: 0 },
      })
      .mockResolvedValueOnce({
        id: 'req-2', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor-1',
        requesterOrgId: 'org-int-1', productId: 'prod-cam', quantity: 1, isKit: false,
        status: 'PENDENTE', responseNotes: null, _count: { fulfillments: 0 },
      });
    const invFindMany = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'inv-1', serialNumber: 'SN-1', productId: 'prod-tot' }])
      .mockResolvedValueOnce([{ id: 'inv-2', serialNumber: 'SN-2', productId: 'prod-cam' }]);

    currentMockTx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-int-1', isDistributor: false, managerId: 'org-gestor-1' }) },
      equipmentDispatchDocument: { findFirst: vi.fn().mockResolvedValue(null), create: docCreate },
      equipmentRequest: { findUnique: reqFindUnique, update: reqUpdate },
      equipmentInventory: { findMany: invFindMany, updateMany: invUpdateMany },
      equipmentRequestFulfillment: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };

    const result = await dispatchKitGroupFromGestor(buildGestorSession(), {
      integratorOrgId: 'org-int-1',
      transportInvoiceNumber: 'NF-9901',
      entries: [
        { requestId: 'req-1', serialNumbers: ['SN-1'] },
        { requestId: 'req-2', serialNumbers: ['SN-2'] },
      ],
    });

    expect(result).toEqual({ requestCount: 2, totalUnits: 2 });
    expect(docCreate).toHaveBeenCalledTimes(1);
    expect(invUpdateMany).toHaveBeenCalledTimes(2);
    expect(reqUpdate).toHaveBeenCalledTimes(2);
  });
});

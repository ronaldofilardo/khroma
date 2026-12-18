import { describe, expect, it, vi } from 'vitest';
import { cancelOwnEquipmentRequest } from './equipment-request-cancel-service';
import type { Session } from '@/server/session';

function buildIntegratorSession(): Session {
  return {
    sessionId: 'sess-integ',
    userId: 'user-integ',
    organizationId: 'org-integ-1',
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrator@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('cancelOwnEquipmentRequest', () => {
  it('cancela pedido pendente do próprio integrador', async () => {
    const updateManyMock = vi.fn().mockResolvedValue({ count: 1 });
    const accountUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    currentMockTx = {
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'req-1',
          status: 'PENDENTE',
          consumerAccountId: 'acc-1',
          originRequestId: null,
          _count: { fulfillments: 0 },
        }),
        updateMany: updateManyMock,
        count: vi.fn().mockResolvedValue(0),
      },
      consumerAccount: { updateMany: accountUpdateMany },
      integratorAccountMarginDefault: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      auditLog: { create: vi.fn() },
    };

    const result = await cancelOwnEquipmentRequest(buildIntegratorSession(), { requestId: 'req-1' });

    expect(result.status).toBe('CANCELADO');
    expect(accountUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'acc-1', dueDayLockedAt: { not: null } } }));
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: 'req-1', status: 'PENDENTE' },
      data: expect.objectContaining({ status: 'CANCELADO' }),
    });
  });

  it('bloqueia cancelamento de pedido que não está pendente', async () => {
    currentMockTx = {
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue({ id: 'req-1', status: 'ATENDIDO' }),
        update: vi.fn(),
      },
    };

    await expect(
      cancelOwnEquipmentRequest(buildIntegratorSession(), { requestId: 'req-1' }),
    ).rejects.toThrow('Apenas solicitações pendentes');
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';
import { cancelOwnEquipmentRequest } from './equipment-request-cancel-service';
import { createEquipmentRequest } from './equipment-request-service';

function buildSession(role: 'GESTOR' | 'INTEGRADOR', orgId: string): Session {
  return {
    sessionId: 'sess-guard',
    userId: 'user-guard',
    organizationId: orgId,
    role,
    scope: role,
    email: 'ops@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('Guardas de pedidos: escalonamento, cancelamento e kit para suporte central', () => {
  it('rejeita escalonamento quando produto diverge, é kit, excede saldo ou já é SUPORTE_CENTRAL', async () => {
    const base = {
      id: 'req-1', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-g',
      requesterOrgId: 'org-i', productId: 'prod-1', quantity: 2, isKit: false,
      status: 'PENDENTE', _count: { fulfillments: 1 },
    };

    const orgMock = { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) };
    currentMockTx = { organization: orgMock, equipmentRequest: { findUnique: vi.fn().mockResolvedValue(base) } };
    await expect(
      escalateEquipmentRequestToSuporte(buildSession('GESTOR', 'org-g'), {
        originRequestId: 'req-1', productId: 'prod-outro', quantity: 1,
      }),
    ).rejects.toThrow('mesmo da solicitação');

    await expect(
      escalateEquipmentRequestToSuporte(buildSession('GESTOR', 'org-g'), {
        originRequestId: 'req-1', productId: 'prod-1', quantity: 2,
      }),
    ).rejects.toThrow('saldo pendente');

    currentMockTx = { organization: orgMock, equipmentRequest: { findUnique: vi.fn().mockResolvedValue({ ...base, isKit: true }) } };
    await expect(
      escalateEquipmentRequestToSuporte(buildSession('GESTOR', 'org-g'), {
        originRequestId: 'req-1', productId: 'prod-1', quantity: 1,
      }),
    ).rejects.toThrow('kit');

    currentMockTx = { organization: orgMock, equipmentRequest: { findUnique: vi.fn().mockResolvedValue({ ...base, destination: 'SUPORTE_CENTRAL' }) } };
    await expect(
      escalateEquipmentRequestToSuporte(buildSession('GESTOR', 'org-g'), {
        originRequestId: 'req-1', productId: 'prod-1', quantity: 1,
      }),
    ).rejects.toThrow('Suporte Central');
  });

  it('bloqueia cancelamento com fulfillment parcial e reabre originRequestId em CANCELADO', async () => {
    currentMockTx = {
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'req-partial', status: 'PENDENTE', originRequestId: null, _count: { fulfillments: 1 },
        }),
      },
    };
    await expect(
      cancelOwnEquipmentRequest(buildSession('INTEGRADOR', 'org-i'), { requestId: 'req-partial' }),
    ).rejects.toThrow('já possui equipamentos despachados');

    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    currentMockTx = {
      equipmentRequest: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'req-child', status: 'PENDENTE', originRequestId: 'req-parent', _count: { fulfillments: 0 },
        }),
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-parent', status: 'ENCAMINHADO_SUPORTE', escalatedRequests: [{ status: 'CANCELADO', fulfillments: [] }],
        }),
        updateMany,
      },
    };
    await cancelOwnEquipmentRequest(buildSession('GESTOR', 'org-g'), { requestId: 'req-child' });
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req-parent', status: 'ENCAMINHADO_SUPORTE' },
        data: expect.objectContaining({ status: 'PENDENTE' }),
      }),
    );
  });

  it('bloqueia criação de pedido isKit para SUPORTE_CENTRAL (Decisão 1A)', async () => {
    currentMockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({ id: 'org-i', managerId: null, manager: null }),
      },
    };
    await expect(
      createEquipmentRequest(buildSession('INTEGRADOR', 'org-i'), {
        productId: 'prod-tot', quantity: 1, isKit: true,
        kitCamerasCount: 2, kitCameraProductId: 'prod-cam', consumerAccountId: 'acc-1',
      }),
    ).rejects.toThrow('Gestor Distribuidor');
  });
});

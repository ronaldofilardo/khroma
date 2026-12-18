import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { escalateMissingRequestsToSuporte } from './equipment-request-batch-escalation-service';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';
import { createEquipmentRequest } from './equipment-request-service';

const REQ_1 = '11111111-1111-4111-8111-111111111111';

function buildSession(role: Session['role'], organizationId = 'org-1'): Session {
  return {
    sessionId: 'sess-1', userId: 'user-1', organizationId,
    role, scope: role === 'SUPORTE' ? 'SUPORTE' : role === 'INTEGRADOR' ? 'INTEGRADOR' : 'GESTOR',
    email: 'ops@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('equipment-request-escalation-guards', () => {
  it('informa mudanca de estado (e nao falta de permissao) quando pedido em lote nao esta PENDENTE', async () => {
    currentMockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) },
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: REQ_1, requestCode: 'PED-2026-00010', destination: 'GESTOR_DISTRIBUIDOR',
            targetOrgId: 'org-1', requesterOrgId: 'org-int', productId: 'prod-1',
            quantity: 1, isKit: false, status: 'ENCAMINHADO_SUPORTE', _count: { fulfillments: 0 },
          },
        ]),
      },
    };

    await expect(
      escalateMissingRequestsToSuporte(buildSession('GESTOR'), {
        entries: [{ originRequestId: REQ_1, quantity: 1 }],
      }),
    ).rejects.toThrow('PED-2026-00010');
  });

  it('bloqueia SUPORTE e GESTOR nao-distribuidor ao encaminhar ou solicitar reposicao', async () => {
    currentMockTx = { organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: false, managerId: null, manager: null }) } };

    await expect(
      escalateEquipmentRequestToSuporte(buildSession('SUPORTE'), { originRequestId: REQ_1, productId: 'p1', quantity: 1 }),
    ).rejects.toThrow('Gestor Distribuidor');

    await expect(
      escalateEquipmentRequestToSuporte(buildSession('GESTOR'), { originRequestId: REQ_1, productId: 'p1', quantity: 1 }),
    ).rejects.toThrow('Distribuidoras');

    await expect(
      createEquipmentRequest(buildSession('SUPORTE'), { productId: 'p1', quantity: 1 }),
    ).rejects.toThrow('não solicita remessa');

    await expect(
      createEquipmentRequest(buildSession('GESTOR'), { productId: 'p1', quantity: 1 }),
    ).rejects.toThrow('Gestor Distribuidor');
  });

  it('permite INTEGRADOR sem gestor distribuidor solicitar diretamente ao Suporte Central', async () => {
    const createMock = vi.fn().mockResolvedValue({ id: 'req-sup', destination: 'SUPORTE_CENTRAL' });
    currentMockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org-int', isDistributor: false, managerId: null, manager: null }) },
      product: { findFirst: vi.fn().mockResolvedValue({ id: 'p1' }) },
      equipmentRequest: { create: createMock },
    };

    const created = await createEquipmentRequest(buildSession('INTEGRADOR', 'org-int'), { productId: 'p1', quantity: 2 });

    expect(created.destination).toBe('SUPORTE_CENTRAL');
    expect(createMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ destination: 'SUPORTE_CENTRAL', targetOrgId: null }),
    }));
  });
});

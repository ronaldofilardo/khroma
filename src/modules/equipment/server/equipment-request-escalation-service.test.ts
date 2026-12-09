import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';

function buildGestorSession(orgId = 'org-gestor-1'): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: orgId,
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(currentMockTx),
  ),
}));

describe('escalateEquipmentRequestToSuporte', () => {
  it('cria pedido ao Suporte com originRequestId e marca o original como ENCAMINHADO_SUPORTE', async () => {
    const updateManyMock = vi.fn().mockResolvedValue({ count: 1 });
    const createMock = vi.fn().mockResolvedValue({ id: 'req-sup', originRequestId: 'req-orig' });
    currentMockTx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-orig',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-gestor-1',
          requesterOrgId: 'org-integ-1',
          productId: 'prod-1',
          quantity: 5,
          isKit: false,
          status: 'PENDENTE',
          _count: { fulfillments: 0 },
        }),
        create: createMock,
        updateMany: updateManyMock,
      },
    };

    const result = await escalateEquipmentRequestToSuporte(buildGestorSession(), {
      originRequestId: 'req-orig',
      productId: 'prod-1',
      quantity: 3,
      notes: 'Reposição para atendimento',
    });

    expect(result.id).toBe('req-sup');
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          destination: 'SUPORTE_CENTRAL',
          targetOrgId: null,
          originRequestId: 'req-orig',
        }),
      }),
    );
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req-orig', status: 'PENDENTE' },
        data: expect.objectContaining({ status: 'ENCAMINHADO_SUPORTE' }),
      }),
    );
  });

  it('rejeita quando solicitação de origem não existe', async () => {
    currentMockTx = { equipmentRequest: { findUnique: vi.fn().mockResolvedValue(null) } };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession(), {
        originRequestId: 'req-missing',
        productId: 'prod-1',
        quantity: 1,
      }),
    ).rejects.toThrow('não encontrada');
  });

  it('rejeita quando solicitação já não está PENDENTE', async () => {
    currentMockTx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-orig',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-gestor-1',
          requesterOrgId: 'org-integ-1',
          status: 'ATENDIDO',
        }),
      },
    };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession(), {
        originRequestId: 'req-orig',
        productId: 'prod-1',
        quantity: 1,
      }),
    ).rejects.toThrow('já foi resolvida');
  });

  it('rejeita quando solicitação pertence a outro gestor', async () => {
    currentMockTx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-orig',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-outro-gestor',
          requesterOrgId: 'org-integ-1',
          productId: 'prod-1',
          quantity: 3,
          isKit: false,
          status: 'PENDENTE',
          _count: { fulfillments: 0 },
        }),
      },
    };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession('org-gestor-1'), {
        originRequestId: 'req-orig',
        productId: 'prod-1',
        quantity: 1,
      }),
    ).rejects.toThrow('permissão');
  });
});

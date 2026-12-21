import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { escalateEquipmentRequestToSuporte } from './equipment-request-escalation-service';

function buildGestorSession(orgId = 'org-gestor-1'): Session {
  return {
    sessionId: 'sess-gestor', userId: 'user-gestor', organizationId: orgId,
    role: 'GESTOR', scope: 'GESTOR', email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

const buildDistributorOrg = () => ({ findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) });

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(currentMockTx),
  ),
}));

describe('escalateEquipmentRequestToSuporte', () => {
  it('cria pedido ao Suporte com FOR UPDATE antes da leitura e resolvedAt nulo', async () => {
    const callOrder: string[] = [];
    const queryRaw = vi.fn().mockImplementation(async (strings: TemplateStringsArray) => {
      const sql = strings.join('');
      return sql.includes('FOR UPDATE') ? callOrder.push('lock') && [] : [];
    });
    const findUnique = vi.fn().mockImplementation(async () => {
      callOrder.push('findUnique');
      return {
        id: 'req-orig', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor-1',
        requesterOrgId: 'org-integ-1', productId: 'prod-1', quantity: 5,
        isKit: false, status: 'PENDENTE', _count: { fulfillments: 0 },
      };
    });
    const updateManyMock = vi.fn().mockResolvedValue({ count: 1 });
    const createMock = vi.fn().mockResolvedValue({ id: 'req-sup', originRequestId: 'req-orig' });
    currentMockTx = {
      $queryRaw: queryRaw,
      organization: buildDistributorOrg(),
      equipmentRequest: { findUnique, create: createMock, updateMany: updateManyMock },
    };

    const result = await escalateEquipmentRequestToSuporte(buildGestorSession(), {
      originRequestId: 'req-orig', productId: 'prod-1', quantity: 3, notes: 'Reposição para atendimento',
    });

    expect(result.id).toBe('req-sup');
    expect(callOrder).toEqual(['lock', 'findUnique']);
    expect(createMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ destination: 'SUPORTE_CENTRAL', targetOrgId: null, originRequestId: 'req-orig' }),
    }));
    expect(updateManyMock).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'req-orig', status: 'PENDENTE' },
      data: expect.objectContaining({ status: 'ENCAMINHADO_SUPORTE', resolvedAt: null }),
    }));
  });

  it('rejeita quando solicitação de origem não existe', async () => {
    currentMockTx = { organization: buildDistributorOrg(), equipmentRequest: { findUnique: vi.fn().mockResolvedValue(null) } };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession(), {
        originRequestId: 'req-missing', productId: 'prod-1', quantity: 1,
      }),
    ).rejects.toThrow('não encontrada');
  });

  it('rejeita quando solicitação já não está PENDENTE', async () => {
    currentMockTx = {
      organization: buildDistributorOrg(),
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-orig', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor-1',
          requesterOrgId: 'org-integ-1', status: 'ATENDIDO',
        }),
      },
    };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession(), {
        originRequestId: 'req-orig', productId: 'prod-1', quantity: 1,
      }),
    ).rejects.toThrow('já foi resolvida');
  });

  it('rejeita quando solicitação pertence a outro gestor', async () => {
    currentMockTx = {
      organization: buildDistributorOrg(),
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-orig', destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-outro-gestor',
          requesterOrgId: 'org-integ-1', productId: 'prod-1', quantity: 3,
          isKit: false, status: 'PENDENTE', _count: { fulfillments: 0 },
        }),
      },
    };

    await expect(
      escalateEquipmentRequestToSuporte(buildGestorSession('org-gestor-1'), {
        originRequestId: 'req-orig', productId: 'prod-1', quantity: 1,
      }),
    ).rejects.toThrow('permissão');
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { escalateMissingRequestsToSuporte } from './equipment-request-batch-escalation-service';

const REQ_1 = '11111111-1111-4111-8111-111111111111';
const REQ_2 = '22222222-2222-4222-8222-222222222222';

function buildSession(role: Session['role'] = 'GESTOR'): Session {
  return {
    sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-gestor',
    role, scope: role === 'SUPORTE' ? 'SUPORTE' : 'GESTOR',
    email: 'gestor@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('escalateMissingRequestsToSuporte', () => {
  it('encaminha faltantes em lote aplicando FOR UPDATE em ordem determinística antes da leitura', async () => {
    const callOrder: string[] = [];
    const queryRaw = vi.fn().mockImplementation(async (strings: TemplateStringsArray, id: string) => {
      const sql = strings.join('');
      return sql.includes('FOR UPDATE') ? callOrder.push(`lock:${id}`) && [] : [];
    });
    const findMany = vi.fn().mockImplementation(async () => {
      callOrder.push('findMany');
      return [
        {
          id: REQ_1, destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor',
          requesterOrgId: 'org-int', productId: 'prod-1', quantity: 2, isKit: false,
          status: 'PENDENTE', requesterOrg: { name: 'Int A' }, _count: { fulfillments: 0 },
        },
        {
          id: REQ_2, destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor',
          requesterOrgId: 'org-int', productId: 'prod-2', quantity: 1, isKit: false,
          status: 'PENDENTE', requesterOrg: { name: 'Int A' }, _count: { fulfillments: 0 },
        },
      ];
    });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const create = vi.fn().mockResolvedValue({ id: 'sup-req' });
    currentMockTx = {
      $queryRaw: queryRaw,
      organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) },
      equipmentRequest: { findMany, updateMany, create },
    };

    const result = await escalateMissingRequestsToSuporte(buildSession(), {
      entries: [
        { originRequestId: REQ_2, quantity: 1 },
        { originRequestId: REQ_1, quantity: 2 },
      ],
    });

    expect(result).toEqual({ escalatedCount: 2, totalUnits: 3 });
    expect(callOrder).toEqual([`lock:${REQ_1}`, `lock:${REQ_2}`, 'findMany']);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'ENCAMINHADO_SUPORTE', resolvedAt: null }),
    }));
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('bloqueia auto-escalonamento pelo SUPORTE e origem duplicada', async () => {
    await expect(
      escalateMissingRequestsToSuporte(buildSession('SUPORTE'), {
        entries: [{ originRequestId: REQ_1, quantity: 1 }],
      }),
    ).rejects.toThrow('Gestor Distribuidor');

    await expect(
      escalateMissingRequestsToSuporte(buildSession(), {
        entries: [
          { originRequestId: REQ_1, quantity: 1 },
          { originRequestId: REQ_1, quantity: 1 },
        ],
      }),
    ).rejects.toThrow('duplicadas');
  });

  it('rejeita quantidade acima do saldo e conflito de concorrencia', async () => {
    currentMockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) },
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: REQ_1, destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-gestor',
            requesterOrgId: 'org-int', productId: 'prod-1', quantity: 2, isKit: false,
            status: 'PENDENTE', requesterOrg: { name: 'Int A' }, _count: { fulfillments: 1 },
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        create: vi.fn(),
      },
    };

    await expect(
      escalateMissingRequestsToSuporte(buildSession(), {
        entries: [{ originRequestId: REQ_1, quantity: 2 }],
      }),
    ).rejects.toThrow('saldo pendente');

    await expect(
      escalateMissingRequestsToSuporte(buildSession(), {
        entries: [{ originRequestId: REQ_1, quantity: 1 }],
      }),
    ).rejects.toThrow('Conflito de concorrência');
  });
});

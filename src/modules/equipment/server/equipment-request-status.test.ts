import { describe, it, expect, vi } from 'vitest';
import { updateEquipmentRequestStatus } from './equipment-request-service';
import type { Session } from '@/server/session';

function buildIntegratorSession(orgId = 'org-integ-1'): Session {
  return {
    sessionId: 'sess-integ',
    userId: 'user-integ',
    organizationId: orgId,
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrador@empresa.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let currentMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(currentMockTx)),
}));

describe('Equipment Request Status', () => {
  it('atualiza o status da solicitação quando autorizado pelo Gestor Distribuidor', async () => {
    const mockTx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-dist-1',
          requesterOrgId: 'org-integ-1',
          status: 'PENDENTE',
        }),
        update: vi.fn().mockResolvedValue({ id: 'req-1', status: 'ATENDIDO' }),
      },
    };
    currentMockTx = mockTx;

    const distributorSession: Session = {
      sessionId: 'sess-dist',
      userId: 'user-dist',
      organizationId: 'org-dist-1',
      role: 'GESTOR',
      scope: 'GESTOR',
      email: 'distribuidor@khroma.com',
      expiresAt: new Date(Date.now() + 3600000),
    };

    const result = await updateEquipmentRequestStatus(distributorSession, {
      requestId: 'req-1',
      status: 'ATENDIDO',
      responseNotes: 'Despachado lote 01',
    });

    expect(result.status).toBe('ATENDIDO');
  });

  it('rejeita atualização quando o usuário não tiver permissão', async () => {
    const mockTx = {
      equipmentRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          destination: 'GESTOR_DISTRIBUIDOR',
          targetOrgId: 'org-dist-outro',
          requesterOrgId: 'org-integ-1',
          status: 'PENDENTE',
        }),
      },
    };
    currentMockTx = mockTx;

    const session = buildIntegratorSession('org-integ-1');
    await expect(
      updateEquipmentRequestStatus(session, {
        requestId: 'req-1',
        status: 'ATENDIDO',
      }),
    ).rejects.toThrow('permissão');
  });
});

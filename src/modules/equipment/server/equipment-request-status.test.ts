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
  it('recusa solicitacao escalada e reabre pedido de origem do gestor', async () => {
    const updateManyMock = vi.fn().mockResolvedValue({ count: 1 });
    const mockTx = {
      equipmentRequest: {
        findUnique: vi.fn()
          .mockResolvedValueOnce({
            id: 'req-1',
            destination: 'SUPORTE_CENTRAL',
            targetOrgId: null,
            requesterOrgId: 'org-dist-1',
            status: 'PENDENTE',
            originRequestId: 'req-orig-1',
            _count: { fulfillments: 0 },
          })
          .mockResolvedValueOnce({
            id: 'req-orig-1',
            status: 'ENCAMINHADO_SUPORTE',
            escalatedRequests: [{ status: 'RECUSADO', fulfillments: [] }],
          }),
        updateMany: updateManyMock,
      },
    };
    currentMockTx = mockTx;

    const suporteSession: Session = {
      sessionId: 'sess-sup',
      userId: 'user-sup',
      organizationId: 'org-suporte',
      role: 'SUPORTE',
      scope: 'SUPORTE',
      email: 'suporte@khroma.com',
      expiresAt: new Date(Date.now() + 3600000),
    };

    const result = await updateEquipmentRequestStatus(suporteSession, {
      requestId: 'req-1',
      status: 'RECUSADO',
      responseNotes: 'Sem estoque central',
    });

    expect(result.status).toBe('RECUSADO');
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req-orig-1', status: 'ENCAMINHADO_SUPORTE' },
        data: expect.objectContaining({ status: 'PENDENTE' }),
      }),
    );
  });

  it('bloqueia ATENDIDO sem despacho fisico de equipamentos', async () => {
    const suporteSession: Session = {
      sessionId: 'sess-sup',
      userId: 'user-sup',
      organizationId: 'org-suporte',
      role: 'SUPORTE',
      scope: 'SUPORTE',
      email: 'suporte@khroma.com',
      expiresAt: new Date(Date.now() + 3600000),
    };

    await expect(
      updateEquipmentRequestStatus(suporteSession, {
        requestId: 'req-1',
        status: 'ATENDIDO' as 'RECUSADO',
      }),
    ).rejects.toThrow('despacho físico');
  });

  it('rejeita atualização quando o usuário não tiver permissão', async () => {
    currentMockTx = {};

    const session = buildIntegratorSession('org-integ-1');
    await expect(
      updateEquipmentRequestStatus(session, {
        requestId: 'req-1',
        status: 'RECUSADO',
      }),
    ).rejects.toThrow('Ação não autorizada');
  });
});

import { describe, it, expect, vi } from 'vitest';
import {
  createEquipmentRequest,
  updateEquipmentRequestStatus,
} from './equipment-request-service';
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

describe('Equipment Request Service', () => {
  it('cria solicitação direcionada ao Gestor Distribuidor quando este for homologado', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1',
          managerId: 'org-gestor-dist',
          manager: { id: 'org-gestor-dist', name: 'Distribuidor SP', isDistributor: true },
        }),
      },
      equipmentRequest: {
        create: vi.fn().mockResolvedValue({
          id: 'req-1',
          destination: 'GESTOR_DISTRIBUIDOR',
          quantity: 5,
          product: { id: 'prod-1', code: 'TOT01', name: 'Totem' },
        }),
      },
    };
    currentMockTx = mockTx;

    const session = buildIntegratorSession('org-integ-1');
    const result = await createEquipmentRequest(session, {
      productId: 'prod-1',
      quantity: 5,
      notes: 'Demanda condomínio',
    });

    expect(result.id).toBe('req-1');
    expect(mockTx.equipmentRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'GESTOR_DISTRIBUIDOR',
        targetOrgId: 'org-gestor-dist',
        quantity: 5,
      }),
      include: expect.any(Object),
    });
  });

  it('cria solicitação de COMBO vinculada a consumidor final e quantidade de câmeras', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1',
          managerId: 'org-gestor-dist',
          manager: { id: 'org-gestor-dist', name: 'Distribuidor SP', isDistributor: true },
        }),
      },
      equipmentRequest: {
        create: vi.fn().mockResolvedValue({
          id: 'req-combo-1',
          destination: 'GESTOR_DISTRIBUIDOR',
          isCombo: true,
          comboCamerasCount: 4,
          consumerAccountId: 'consumer-abc',
        }),
      },
    };
    currentMockTx = mockTx;

    const session = buildIntegratorSession('org-integ-1');
    const result = await createEquipmentRequest(session, {
      productId: 'totem-prod-id',
      quantity: 1,
      isCombo: true,
      comboCamerasCount: 4,
      comboCameraProductId: 'camera-prod-id',
      consumerAccountId: 'consumer-abc',
      notes: 'Instalação Condomínio Solar',
    });

    expect(result.id).toBe('req-combo-1');
    expect(mockTx.equipmentRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        isCombo: true,
        comboCamerasCount: 4,
        comboCameraProductId: 'camera-prod-id',
        consumerAccountId: 'consumer-abc',
      }),
      include: expect.any(Object),
    });
  });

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

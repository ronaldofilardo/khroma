import { describe, it, expect, vi } from 'vitest';
import {
  createEquipmentRequest,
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
      product: { findFirst: vi.fn().mockResolvedValue({ id: 'prod-1' }) },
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

  it('cria solicitação de KIT vinculada a consumidor final e quantidade de câmeras', async () => {
    const mockTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-integ-1',
          managerId: 'org-gestor-dist',
          manager: { id: 'org-gestor-dist', name: 'Distribuidor SP', isDistributor: true },
        }),
      },
      product: { findFirst: vi.fn().mockResolvedValue({ id: 'totem-prod-id' }) },
      consumerAccount: { findFirst: vi.fn().mockResolvedValue({ id: 'consumer-abc' }) },
      equipmentRequest: {
        create: vi.fn().mockResolvedValue({
          id: 'req-kit-1',
          destination: 'GESTOR_DISTRIBUIDOR',
          isKit: true,
          kitCamerasCount: 4,
          consumerAccountId: 'consumer-abc',
        }),
      },
    };
    currentMockTx = mockTx;

    const session = buildIntegratorSession('org-integ-1');
    const result = await createEquipmentRequest(session, {
      productId: 'totem-prod-id',
      quantity: 1,
      isKit: true,
      kitCamerasCount: 4,
      kitCameraProductId: 'camera-prod-id',
      consumerAccountId: 'consumer-abc',
      notes: 'Instalação Condomínio Solar',
    });

    expect(result.id).toBe('req-kit-1');
    expect(mockTx.equipmentRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        isKit: true,
        kitCamerasCount: 4,
        kitCameraProductId: 'camera-prod-id',
        consumerAccountId: 'consumer-abc',
      }),
      include: expect.any(Object),
    });
  });
});

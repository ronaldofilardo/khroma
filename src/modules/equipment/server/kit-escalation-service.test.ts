import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { escalateKitShortageToSuporte } from './kit-escalation-service';

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));
vi.mock('./equipment-audit', () => ({ recordEquipmentAudit: vi.fn().mockResolvedValue(undefined) }));
vi.mock('./equipment-request-lock', () => ({ lockEquipmentRequest: vi.fn().mockResolvedValue(undefined) }));
vi.mock('./kit-escalation-notifications', () => ({ notifyKitShortageEscalated: vi.fn().mockResolvedValue(undefined) }));

const gestorSession: Session = {
  sessionId: 'sess-1', userId: 'user-gestor', organizationId: 'org-gestor',
  role: 'GESTOR', scope: 'GESTOR', email: 'gestor@khroma.com', expiresAt: new Date(Date.now() + 3600000),
};

const baseKit = {
  id: 'req-kit-1', requestCode: 'PED-KIT-1', destination: 'GESTOR_DISTRIBUIDOR',
  targetOrgId: 'org-gestor', requesterOrgId: 'org-int', productId: 'prod-totem',
  quantity: 1, isKit: true, kitCamerasCount: 2, kitCameraProductId: 'prod-cam',
  status: 'PENDENTE', _count: { fulfillments: 0 },
};

describe('escalateKitShortageToSuporte', () => {
  it('cria dois pedidos ao suporte quando principal e cameras faltam', async () => {
    const create = vi.fn()
      .mockResolvedValueOnce({ id: 'sup-1', requestCode: 'PED-SUP-1', quantity: 1 })
      .mockResolvedValueOnce({ id: 'sup-2', requestCode: 'PED-SUP-2', quantity: 2 });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) },
      equipmentRequest: { findUnique: vi.fn().mockResolvedValue(baseKit), updateMany, create },
      equipmentInventory: { findMany: vi.fn().mockResolvedValue([]) },
    };

    const result = await escalateKitShortageToSuporte(gestorSession, { originRequestId: 'req-kit-1' });
    expect(result.requestCodes).toEqual(['PED-SUP-1', 'PED-SUP-2']);
    expect(result.totalEntries).toBe(2);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'req-kit-1', status: 'PENDENTE' } }));
  });

  it('rejeita escalonamento quando estoque local e transito cobrem o kit', async () => {
    activeMockTx = {
      organization: { findUnique: vi.fn().mockResolvedValue({ isDistributor: true }) },
      equipmentRequest: { findUnique: vi.fn().mockResolvedValue(baseKit), updateMany: vi.fn(), create: vi.fn() },
      equipmentInventory: { findMany: vi.fn().mockResolvedValue([{ productId: 'prod-totem' }, { productId: 'prod-cam' }, { productId: 'prod-cam' }]) },
    };

    await expect(escalateKitShortageToSuporte(gestorSession, { originRequestId: 'req-kit-1' }))
      .rejects.toBeInstanceOf(ValidationError);
  });
});

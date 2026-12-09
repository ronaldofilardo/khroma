import { describe, it, expect, vi } from 'vitest';
import { verifyAndAcceptKit } from './equipment-kit-receipt-service';
import type { Session } from '@/server/session';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-distribuidor-01',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'distribuidor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Equipment Kit Service', () => {
  it('conclui conferencia com sucesso e consigna kit ao integrador', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-01',
          assignedOrgId: 'org-distribuidor-01',
          status: 'EM_TRANSITO_INTEGRADOR',
          bundleComponents: [
            { id: 'cam-uuid-1', serialNumber: 'CAM-01', status: 'EM_TRANSITO_INTEGRADOR', assignedOrgId: 'org-distribuidor-01' },
            { id: 'cam-uuid-2', serialNumber: 'CAM-02', status: 'EM_TRANSITO_INTEGRADOR', assignedOrgId: 'org-distribuidor-01' },
          ],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
      equipmentMovement: {
        findMany: vi.fn().mockResolvedValue([{ inventoryId: 'totem-uuid', requestId: 'req-kit-1' }]),
        createMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await verifyAndAcceptKit(session, {
      parentSerial: 'TOT-01',
      scannedComponentSerials: ['CAM-01', 'CAM-02'],
    });

    expect(result.verifiedCount).toBe(3);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['totem-uuid', 'cam-uuid-1', 'cam-uuid-2'] }, status: 'EM_TRANSITO_INTEGRADOR' },
      data: {
        status: 'CONSIGNADO_INTEGRADOR',
        updatedBy: 'user-gestor',
      },
    });
  });

  it('bloqueia conferencia quando serial nao confere com as pecas acopladas', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-01',
          assignedOrgId: 'org-distribuidor-01',
          status: 'EM_TRANSITO_INTEGRADOR',
          bundleComponents: [
            { id: 'cam-uuid-1', serialNumber: 'CAM-01', status: 'EM_TRANSITO_INTEGRADOR', assignedOrgId: 'org-distribuidor-01' },
          ],
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    await expect(
      verifyAndAcceptKit(session, {
        parentSerial: 'TOT-01',
        scannedComponentSerials: ['CAM-99'],
      }),
    ).rejects.toThrow('Divergência na conferência');
  });

  it('bloqueia integrador de aceitar kit pertencente a outra organizacao', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-02',
          assignedOrgId: 'org-integrador-outro',
          status: 'EM_TRANSITO_INTEGRADOR',
          bundleComponents: [
            { id: 'cam-uuid-1', serialNumber: 'CAM-01', status: 'EM_TRANSITO_INTEGRADOR', assignedOrgId: 'org-distribuidor-01' },
          ],
        }),
      },
    };
    activeMockTx = mockTx;

    const integratorSession: Session = {
      sessionId: 'sess-integ',
      userId: 'user-integ',
      organizationId: 'org-integrador-01',
      role: 'INTEGRADOR',
      scope: 'INTEGRADOR',
      email: 'integrador@khroma.com',
      expiresAt: new Date(Date.now() + 3600000),
    };

    await expect(
      verifyAndAcceptKit(integratorSession, {
        parentSerial: 'TOT-02',
        scannedComponentSerials: ['CAM-01'],
      }),
    ).rejects.toThrow('não pertence à sua organização');
  });
});

import { describe, it, expect, vi } from 'vitest';
import {
  assembleAndDispatchCombo,
  verifyAndAcceptCombo,
} from './equipment-combo-service';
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

describe('Equipment Combo Service', () => {
  it('monta combo vinculando componentes ao totem e despacha para integrador com consumidor', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-01',
          status: 'ESTOQUE_GESTOR',
          distributorOrgId: 'org-distribuidor-01',
          parentInventoryId: null,
        }),
        findMany: vi.fn().mockResolvedValue([
          { id: 'cam-uuid-1', serialNumber: 'CAM-01' },
          { id: 'cam-uuid-2', serialNumber: 'CAM-02' },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
        update: vi.fn().mockResolvedValue({}),
      },
      equipmentRequest: {
        update: vi.fn().mockResolvedValue({}),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await assembleAndDispatchCombo(session, {
      parentSerial: 'TOT-01',
      componentSerials: ['CAM-01', 'CAM-02'],
      integratorOrgId: 'org-integrador-99',
      consumerAccountId: 'consumer-target-1',
      requestId: 'req-combo-01',
    });

    expect(result.parentSerial).toBe('TOT-01');
    expect(result.componentCount).toBe(2);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['cam-uuid-1', 'cam-uuid-2'] } },
      data: expect.objectContaining({
        parentInventoryId: 'totem-uuid',
        assignedOrgId: 'org-integrador-99',
        status: 'EM_TRANSITO_INTEGRADOR',
        currentConsumerAccountId: 'consumer-target-1',
      }),
    });
    expect(mockTx.equipmentInventory.update).toHaveBeenCalledWith({
      where: { id: 'totem-uuid' },
      data: expect.objectContaining({
        assignedOrgId: 'org-integrador-99',
        status: 'EM_TRANSITO_INTEGRADOR',
        currentConsumerAccountId: 'consumer-target-1',
      }),
    });
    expect(mockTx.equipmentRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-combo-01' },
      data: expect.objectContaining({
        status: 'ATENDIDO',
      }),
    });
  });

  it('conclui conferencia com sucesso e consigna combo ao integrador', async () => {
    const mockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'totem-uuid',
          serialNumber: 'TOT-01',
          status: 'EM_TRANSITO_INTEGRADOR',
          bundleComponents: [
            { id: 'cam-uuid-1', serialNumber: 'CAM-01' },
            { id: 'cam-uuid-2', serialNumber: 'CAM-02' },
          ],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await verifyAndAcceptCombo(session, {
      parentSerial: 'TOT-01',
      scannedComponentSerials: ['CAM-01', 'CAM-02'],
    });

    expect(result.verifiedCount).toBe(3);
    expect(mockTx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['totem-uuid', 'cam-uuid-1', 'cam-uuid-2'] } },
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
          status: 'EM_TRANSITO_INTEGRADOR',
          bundleComponents: [{ id: 'cam-uuid-1', serialNumber: 'CAM-01' }],
        }),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    await expect(
      verifyAndAcceptCombo(session, {
        parentSerial: 'TOT-01',
        scannedComponentSerials: ['CAM-99'],
      }),
    ).rejects.toThrow('Divergência na conferência');
  });
});

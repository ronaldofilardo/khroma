import { describe, expect, it, vi } from 'vitest';
import { assembleAndDispatchCombo } from './equipment-combo-assembly-service';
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

describe('assembleAndDispatchCombo', () => {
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

    const result = await assembleAndDispatchCombo(buildGestorSession(), {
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
});

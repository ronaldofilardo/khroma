import { describe, it, expect, vi } from 'vitest';
import { confirmHardwareReceipt } from './equipment-receipt-service';
import { returnHardwareToGestor } from './equipment-return-service';
import type { Session } from '@/server/session';

function buildSession(role: 'GESTOR' | 'INTEGRADOR', organizationId: string): Session {
  return {
    sessionId: 'sess-01', userId: 'user-01', organizationId, role, scope: role,
    email: 'ops@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Receipt and Return Guardrails', () => {
  it('bloqueia recebimento em massa de equipamento pai de personalizacao pelo integrador', async () => {
    activeMockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'tot-1', serialNumber: 'TOT-01', status: 'EM_TRANSITO_INTEGRADOR',
            distributorOrgId: 'org-gestor', assignedOrgId: 'org-integ', parentInventoryId: null,
            _count: { bundleComponents: 2 },
          },
        ]),
      },
    };

    await expect(
      confirmHardwareReceipt(buildSession('INTEGRADOR', 'org-integ'), ['TOT-01'], 'INTEGRADOR'),
    ).rejects.toThrow('conferência de seriais do combo');
  });

  it('bloqueia recebimento avulso de componente acoplado a combo', async () => {
    activeMockTx = {
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'cam-1', serialNumber: 'CAM-01', status: 'EM_TRANSITO_INTEGRADOR',
            distributorOrgId: 'org-gestor', assignedOrgId: 'org-integ', parentInventoryId: 'tot-1',
            _count: { bundleComponents: 0 },
          },
        ]),
      },
    };

    await expect(
      confirmHardwareReceipt(buildSession('INTEGRADOR', 'org-integ'), ['CAM-01'], 'INTEGRADOR'),
    ).rejects.toThrow('Componentes acoplados');
  });

  it('bloqueia devolucao individual de componente filho de personalizacao', async () => {
    activeMockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'cam-1', serialNumber: 'CAM-01', status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null, distributorOrgId: 'org-gestor',
          assignedOrgId: 'org-integ', parentInventoryId: 'tot-1', bundleComponents: [],
        }),
      },
    };

    await expect(
      returnHardwareToGestor(buildSession('GESTOR', 'org-gestor'), 'CAM-01'),
    ).rejects.toThrow('equipamento principal');
  });

  it('devolve personalizacao inteira ao gestor e desativa contrato com servicos filhos', async () => {
    const updateManyInventory = vi.fn().mockResolvedValue({ count: 2 });
    const updateManyContract = vi.fn().mockResolvedValue({ count: 1 });
    activeMockTx = {
      equipmentInventory: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'tot-1', serialNumber: 'TOT-01', status: 'INSTALADO',
          currentConsumerAccountId: 'cons-1', distributorOrgId: 'org-gestor',
          assignedOrgId: 'org-integ', parentInventoryId: null,
          bundleComponents: [{ id: 'cam-1', serialNumber: 'CAM-01', status: 'INSTALADO' }],
        }),
        updateMany: updateManyInventory,
      },
      contractItem: { updateMany: updateManyContract },
      equipmentMovement: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
    };

    const result = await returnHardwareToGestor(buildSession('GESTOR', 'org-gestor'), 'TOT-01');

    expect(result.returnedCount).toBe(2);
    expect(updateManyContract).toHaveBeenCalledTimes(2);
    expect(updateManyInventory).toHaveBeenCalledWith({
      where: { id: { in: ['tot-1', 'cam-1'] } },
      data: expect.objectContaining({
        status: 'ESTOQUE_GESTOR', assignedOrgId: null, currentConsumerAccountId: null,
        installedAt: null, activationStatus: null, parentInventoryId: null,
      }),
    });
  });
});

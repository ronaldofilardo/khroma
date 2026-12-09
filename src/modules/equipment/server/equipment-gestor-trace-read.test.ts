import { describe, it, expect, vi } from 'vitest';
import { getGestorRegionalEquipmentTrace } from './equipment-gestor-trace-read';
import type { Session } from '@/server/session';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-gestor-01',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));

describe('Equipment Gestor Regional Trace Read', () => {
  it('agrupa equipamentos da regional por status e lista detalhes', async () => {
    const mockTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'integ-01' },
          { id: 'integ-02' },
        ]),
      },
      equipmentInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'equip-01',
            serialNumber: 'TOTEM-01',
            status: 'ESTOQUE_GESTOR',
            product: { name: 'Totem Guardião' },
            assignedOrg: null,
            currentConsumerAccount: null,
            bundleComponents: [
              { serialNumber: 'CAM-01' },
              { serialNumber: 'CAM-02' },
            ],
            fulfillments: [
              { request: { requestCode: 'PED-2026-00010', originRequest: { requestCode: 'PED-2026-00009' } } },
            ],
          },
          {
            id: 'equip-02',
            serialNumber: 'TOTEM-02',
            status: 'EM_TRANSITO_INTEGRADOR',
            product: { name: 'Totem Guardião' },
            assignedOrg: { name: 'Integrador Alfa' },
            currentConsumerAccount: null,
            bundleComponents: [],
          },
          {
            id: 'equip-03',
            serialNumber: 'TOTEM-03',
            status: 'CONSIGNADO_INTEGRADOR',
            product: { name: 'Totem Guardião' },
            assignedOrg: { name: 'Integrador Alfa' },
            currentConsumerAccount: null,
            bundleComponents: [],
          },
          {
            id: 'equip-04',
            serialNumber: 'TOTEM-04',
            status: 'INSTALADO',
            product: { name: 'Totem Guardião' },
            assignedOrg: { name: 'Integrador Alfa' },
            currentConsumerAccount: { name: 'Supermercado Silva' },
            bundleComponents: [],
          },
        ]),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await getGestorRegionalEquipmentTrace(session);

    expect(result.totalRegionalFleet).toBe(4);
    expect(result.inDistributorStockCount).toBe(1);
    expect(result.inTransitCount).toBe(1);
    expect(result.consignedWithIntegratorsCount).toBe(1);
    expect(result.installedCount).toBe(1);
    expect(result.fleet.length).toBe(4);

    expect(result.fleet[0]).toMatchObject({
      serialNumber: 'TOTEM-01',
      componentsCount: 2,
      componentSerials: ['CAM-01', 'CAM-02'],
      activeRequestCode: 'PED-2026-00010',
      originRequestCode: 'PED-2026-00009',
    });
  });
});

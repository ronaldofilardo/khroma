import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const txMock = {
  $queryRaw: vi.fn(),
  equipmentInventory: { findMany: vi.fn(), findFirst: vi.fn() },
  contractItem: { findMany: vi.fn() },
  charge: { findMany: vi.fn() },
  organization: { findMany: vi.fn() },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { listDistributorStockTracking } from './stock-tracking-read';
import { getDistributorStockSerialDetail } from './stock-tracking-detail-read';

const GESTOR_SESSION: Session = {
  sessionId: 'sess-ges', userId: 'usr-ges', organizationId: '22222222-2222-4222-8222-222222222222',
  email: 'gestor@khroma.local', expiresAt: new Date('2027-01-01T00:00:00Z'),
  role: 'GESTOR', scope: 'GESTOR',
};

const INTEGRADOR_SESSION: Session = {
  ...GESTOR_SESSION, role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

afterEach(() => vi.clearAllMocks());

describe('listDistributorStockTracking', () => {
  it('bloqueia acesso de INTEGRADOR sem permissão equipment:request:manage (RBAC R-09)', async () => {
    await expect(listDistributorStockTracking(INTEGRADOR_SESSION)).rejects.toThrow();
    expect(txMock.$queryRaw).not.toHaveBeenCalled();
  });

  it('retorna KPIs regionais do distribuidor, inclui kit pai e omite supplier por RLS', async () => {
    txMock.$queryRaw
      .mockResolvedValueOnce([{ id: 'nvr-1', total_count: 1 }])
      .mockResolvedValueOnce([{
        total: 10, central_stock: 0, in_transit: 3, with_partner: 5,
        in_transit_manager: 2, with_manager: 3, with_integrators: 3,
        active_at_client: 1, installed_awaiting_license: 1, comodato_attention: 0,
        license_overdue: 0, alert_count: 0, rma_count: 0, written_off_count: 0,
      }]);
    txMock.equipmentInventory.findMany.mockResolvedValueOnce([{
      id: 'nvr-1', serialNumber: 'NVR-100', parentInventoryId: null, parentInventory: null,
      _count: { bundleComponents: 4 }, status: 'ESTOQUE_GESTOR', activationStatus: null,
      updatedAt: new Date('2026-12-15T10:00:00Z'),
      product: { id: 'p-nvr', code: 'NVR-8', name: 'NVR 8 Canais' },
      batch: { code: 'L-20', supplierInvoiceNumber: 'NF-88' },
      distributorOrg: { name: 'Gestor Sul' }, assignedOrg: null, currentConsumerAccount: null,
      fulfillments: [], movements: [], comodatoLinks: [],
    }]);
    txMock.contractItem.findMany.mockResolvedValueOnce([]);

    const page = await listDistributorStockTracking(GESTOR_SESSION, {
      bucket: 'WITH_MANAGER',
      integratorId: '33333333-3333-4333-8333-333333333333',
    });
    const findManyArg = txMock.equipmentInventory.findMany.mock.calls[0]?.[0];

    expect(findManyArg.select.batch.select).not.toHaveProperty('supplier');
    expect(page.kpis.inTransitManager).toBe(2);
    expect(page.kpis.withManager).toBe(3);
    expect(page.kpis.withIntegrators).toBe(3);
    expect(page.rows[0]).toMatchObject({
      serialNumber: 'NVR-100',
      kitRole: 'KIT_PARENT',
      bundleComponentCount: 4,
      supplierName: null,
    });
  });
});

describe('getDistributorStockSerialDetail', () => {
  it('força distributorOrgId da sessão (anti-IDOR R-39) e omite supplier', async () => {
    txMock.equipmentInventory.findFirst.mockResolvedValueOnce({
      id: 'nvr-1', serialNumber: 'NVR-100', status: 'ESTOQUE_GESTOR', activationStatus: null,
      replacedBySerial: null, replacesSerial: null, parentInventoryId: null,
      parentInventory: null, bundleComponents: [],
      product: { code: 'NVR-8', name: 'NVR 8 Canais' },
      batch: { code: 'L-20', supplierInvoiceNumber: 'NF-88' },
      distributorOrg: { name: 'Gestor Sul' }, assignedOrg: null, currentConsumerAccount: null,
      movements: [], comodatoLinks: [],
    });
    txMock.contractItem.findMany.mockResolvedValueOnce([]);

    const detail = await getDistributorStockSerialDetail(GESTOR_SESSION, 'NVR-100');
    const findFirstArg = txMock.equipmentInventory.findFirst.mock.calls[0]?.[0];

    expect(findFirstArg.where).toEqual({
      serialNumber: 'NVR-100',
      distributorOrgId: GESTOR_SESSION.organizationId,
    });
    expect(findFirstArg.select.batch.select).not.toHaveProperty('supplier');
    expect(detail.serialNumber).toBe('NVR-100');
  });
});

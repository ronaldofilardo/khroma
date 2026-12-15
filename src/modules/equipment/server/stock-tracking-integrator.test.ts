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

import { listIntegratorStockTracking } from './stock-tracking-read';
import { getIntegratorStockSerialDetail } from './stock-tracking-detail-read';

const INTEGRADOR_SESSION: Session = {
  sessionId: 'sess-int', userId: 'usr-int', organizationId: '11111111-1111-4111-8111-111111111111',
  email: 'int@khroma.local', expiresAt: new Date('2027-01-01T00:00:00Z'),
  role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const GESTOR_SESSION: Session = {
  ...INTEGRADOR_SESSION, role: 'GESTOR', scope: 'GESTOR',
};

afterEach(() => vi.clearAllMocks());

describe('listIntegratorStockTracking', () => {
  it('bloqueia acesso de GESTOR mesmo com equipment:receive (RBAC + escopo)', async () => {
    await expect(listIntegratorStockTracking(GESTOR_SESSION)).rejects.toThrow();
    expect(txMock.$queryRaw).not.toHaveBeenCalled();
  });

  it('retorna componente de kit com S/N do pai, KPIs RMA/Baixados e omite supplier por RLS', async () => {
    txMock.$queryRaw
      .mockResolvedValueOnce([{ id: 'cam-1', total_count: 1 }])
      .mockResolvedValueOnce([{
        total: 3, central_stock: 0, in_transit: 1, with_partner: 1, active_at_client: 0,
        installed_awaiting_license: 0, comodato_attention: 0, license_overdue: 0,
        alert_count: 1, rma_count: 1, written_off_count: 0,
      }]);
    txMock.equipmentInventory.findMany.mockResolvedValueOnce([{
      id: 'cam-1', serialNumber: 'CAM-001', parentInventoryId: 'nvr-1',
      parentInventory: { serialNumber: 'NVR-900' }, _count: { bundleComponents: 0 },
      status: 'CONSIGNADO_INTEGRADOR', activationStatus: null,
      updatedAt: new Date('2026-12-15T10:00:00Z'),
      product: { id: 'p-cam', code: 'CAM-IP', name: 'Câmera IP' },
      batch: { code: 'L-10', supplierInvoiceNumber: 'NF-44' },
      distributorOrg: { name: 'Gestor Sul' }, assignedOrg: { name: 'Int Alpha' },
      currentConsumerAccount: null, fulfillments: [], movements: [], comodatoLinks: [],
    }]);
    txMock.contractItem.findMany.mockResolvedValueOnce([]);

    const page = await listIntegratorStockTracking(INTEGRADOR_SESSION, { kitRole: 'KIT_COMPONENT' });
    const findManyArg = txMock.equipmentInventory.findMany.mock.calls[0]?.[0];

    expect(findManyArg.select.batch.select).not.toHaveProperty('supplier');
    expect(page.kpis.rmaCount).toBe(1);
    expect(page.kpis.writtenOffCount).toBe(0);
    expect(page.rows[0]).toMatchObject({
      serialNumber: 'CAM-001',
      kitRole: 'KIT_COMPONENT',
      parentSerialNumber: 'NVR-900',
      supplierName: null,
    });
  });
});

describe('getIntegratorStockSerialDetail', () => {
  it('força assignedOrgId da sessão (anti-IDOR R-39) e mapeia kitInfo + fallback de org', async () => {
    txMock.equipmentInventory.findFirst.mockResolvedValueOnce({
      id: 'cam-1', serialNumber: 'CAM-001', status: 'CONSIGNADO_INTEGRADOR', activationStatus: null,
      replacedBySerial: null, replacesSerial: null, parentInventoryId: 'nvr-1',
      parentInventory: {
        serialNumber: 'NVR-900', status: 'CONSIGNADO_INTEGRADOR',
        product: { code: 'NVR-8', name: 'NVR 8 Canais' },
        bundleComponents: [
          { serialNumber: 'CAM-001', status: 'CONSIGNADO_INTEGRADOR', product: { code: 'CAM-IP', name: 'Câmera IP' } },
          { serialNumber: 'CAM-002', status: 'CONSIGNADO_INTEGRADOR', product: { code: 'CAM-IP', name: 'Câmera IP' } },
        ],
      },
      bundleComponents: [],
      product: { code: 'CAM-IP', name: 'Câmera IP' },
      batch: { code: 'L-10', supplierInvoiceNumber: 'NF-44' },
      distributorOrg: null, assignedOrg: { name: 'Int Alpha' }, currentConsumerAccount: null,
      movements: [{
        id: 'mv-1', fromStatus: 'EM_ESTOQUE', toStatus: 'EM_TRANSITO_INTEGRADOR',
        fromOrgId: 'org-suporte-oculta', toOrgId: INTEGRADOR_SESSION.organizationId,
        reason: null, occurredAt: new Date('2026-12-10T10:00:00Z'), request: null, dispatchDocument: null,
      }],
      comodatoLinks: [],
    });
    txMock.organization.findMany.mockResolvedValueOnce([
      { id: INTEGRADOR_SESSION.organizationId, name: 'Int Alpha' },
    ]);
    txMock.contractItem.findMany.mockResolvedValueOnce([]);

    const detail = await getIntegratorStockSerialDetail(INTEGRADOR_SESSION, 'CAM-001');
    const findFirstArg = txMock.equipmentInventory.findFirst.mock.calls[0]?.[0];

    expect(findFirstArg.where).toEqual({
      serialNumber: 'CAM-001',
      assignedOrgId: INTEGRADOR_SESSION.organizationId,
    });
    expect(findFirstArg.select.batch.select).not.toHaveProperty('supplier');
    expect(detail.kitInfo.kitRole).toBe('KIT_COMPONENT');
    expect(detail.kitInfo.parent?.serialNumber).toBe('NVR-900');
    expect(detail.kitInfo.siblings.map((sib) => sib.serialNumber)).toEqual(['CAM-002']);
    expect(detail.movements[0]?.fromOrgName).toBe('Khroma / Origem');
  });
});

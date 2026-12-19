import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const txMock = {
  $queryRaw: vi.fn(),
  equipmentInventory: { findMany: vi.fn() },
  contractItem: { findMany: vi.fn() },
  charge: { findMany: vi.fn() },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { listIntegratorStockTracking, listStockTracking } from './stock-tracking-read';

const SUPORTE_SESSION: Session = {
  sessionId: 'sess-1', userId: 'usr-1', organizationId: 'org-sup',
  email: 'suporte@khroma.local', expiresAt: new Date('2027-01-01T00:00:00Z'),
  role: 'SUPORTE', scope: 'SUPORTE',
};

const INTEGRADOR_SESSION: Session = {
  ...SUPORTE_SESSION, organizationId: 'org-int', role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

const KPI_ROW = {
  total: 1, central_stock: 0, in_transit: 0, with_partner: 0, active_at_client: 0,
  installed_awaiting_license: 1, comodato_attention: 0, license_overdue: 0,
  alert_count: 0, rma_count: 0, written_off_count: 0,
};

function mockPageWithLocation() {
  txMock.$queryRaw.mockResolvedValueOnce([{ id: 'inv-1', total_count: 1 }]).mockResolvedValueOnce([KPI_ROW]);
  txMock.equipmentInventory.findMany.mockResolvedValueOnce([{
    id: 'inv-1', serialNumber: 'SN-100', parentInventoryId: null, parentInventory: null,
    _count: { bundleComponents: 0 }, status: 'INSTALADO', activationStatus: null,
    updatedAt: new Date('2026-12-15T10:00:00Z'),
    product: { id: 'p-1', code: 'CAM-01', name: 'Câmera' },
    batch: { code: 'L-01', supplierInvoiceNumber: 'NF-9', supplier: { name: 'Fornecedor A' } },
    distributorOrg: null, assignedOrg: { name: 'Integrador X' },
    currentConsumerAccount: { name: 'Cliente Z', cep: '01310100' },
    fulfillments: [], movements: [{ dispatchDocument: { documentNumber: 'REM-55' } }], comodatoLinks: [],
  }]);
  txMock.contractItem.findMany.mockResolvedValueOnce([{
    id: 'ci-hw', serialNumber: 'SN-100', status: 'LIGADO', activationStatus: 'DESATIVADO',
    deletedAt: null, replacedByItemId: null, installedAt: new Date('2026-12-10T00:00:00Z'),
    createdAt: new Date('2026-12-10T00:00:00Z'), addressSnapshot: 'Rua A, 10',
    latitude: -23.55052, longitude: -46.63331, accuracyMeters: 15,
    childServices: [{ id: 'ci-svc', status: 'LIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' }],
  }]);
  txMock.charge.findMany.mockResolvedValueOnce([{
    id: 'ch-1', status: 'EMITIDA', dueDate: new Date('2026-12-30T00:00:00Z'), period: '2026-12',
    paidAt: null, boletoSentAt: new Date('2026-12-12T00:00:00Z'), integratorReportedPaidAt: null,
    items: [{ contractItemId: null, contractItemLinks: [{ contractItemId: 'ci-svc' }] }],
  }]);
}

afterEach(() => vi.clearAllMocks());

describe('listStockTracking', () => {
  it('bloqueia acesso sem permissão equipment:stock-read (RBAC R-09)', async () => {
    await expect(listStockTracking(INTEGRADOR_SESSION)).rejects.toThrow();
    expect(txMock.$queryRaw).not.toHaveBeenCalled();
  });

  it('executa contagem constante de queries (anti-N+1 R-50) e retorna licença e GPS para SUPORTE', async () => {
    mockPageWithLocation();
    const page = await listStockTracking(SUPORTE_SESSION, { page: 1, pageSize: 50 });

    expect(txMock.$queryRaw).toHaveBeenCalledTimes(2);
    expect(txMock.equipmentInventory.findMany).toHaveBeenCalledTimes(1);
    expect(txMock.contractItem.findMany).toHaveBeenCalledTimes(1);
    expect(txMock.charge.findMany).toHaveBeenCalledTimes(1);
    expect(page.rows[0]).toMatchObject({
      serialNumber: 'SN-100',
      lifecycleStage: 'INSTALLED_AWAITING_LICENSE',
      effectiveActivationStatus: 'AGUARDANDO_PAGAMENTO',
      locationPrecision: 'GPS',
      consumerCep: '01310100',
      gps: { latitude: -23.55052, longitude: -46.63331, accuracyMeters: 15 },
      license: { state: 'AWAITING_PAYMENT', latestPeriod: '2026-12' },
      lastDispatchDocNumber: 'REM-55',
    });
  });

  it('não expõe CEP ou GPS na leitura de INTEGRADOR (minimização LGPD R-38)', async () => {
    mockPageWithLocation();
    const page = await listIntegratorStockTracking(INTEGRADOR_SESSION, { page: 1, pageSize: 50 });

    expect(page.rows[0]).toMatchObject({
      locationPrecision: 'NONE',
      consumerCep: null,
      gps: null,
    });
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  queryMapEquipmentRows: vi.fn(),
  queryMapFilterOrgs: vi.fn(),
  resolveCepsWithCache: vi.fn(),
  txExecuteMock: vi.fn((_session: unknown, _perm: unknown, fn: (tx: unknown) => unknown) => fn({})),
}));

vi.mock('@/server/tenant-transaction', () => ({ executeTenantTransaction: mocks.txExecuteMock }));
vi.mock('./equipment-map-repository', () => ({
  queryMapEquipmentRows: mocks.queryMapEquipmentRows,
  queryMapFilterOrgs: mocks.queryMapFilterOrgs,
}));
vi.mock('./cep-geocode-service', () => ({ resolveCepsWithCache: mocks.resolveCepsWithCache }));

import { loadEquipmentMap } from './equipment-map-read';

const SUPORTE_SESSION: Session = {
  sessionId: 'sess-1', userId: 'usr-1', organizationId: 'org-sup',
  email: 'suporte@khroma.local', expiresAt: new Date('2027-01-01T00:00:00Z'),
  role: 'SUPORTE', scope: 'SUPORTE',
};
const INTEGRADOR_SESSION: Session = {
  ...SUPORTE_SESSION, role: 'INTEGRADOR', scope: 'INTEGRADOR', organizationId: 'org-int',
};

afterEach(() => vi.clearAllMocks());

describe('loadEquipmentMap', () => {
  it('bloqueia acesso sem permissão equipment:stock-read (RBAC R-09)', async () => {
    await expect(loadEquipmentMap(INTEGRADOR_SESSION)).rejects.toThrow();
    expect(mocks.txExecuteMock).not.toHaveBeenCalled();
    expect(mocks.resolveCepsWithCache).not.toHaveBeenCalled();
  });

  it('executa geocodificação fora da transação e agrupa os equipamentos em pinos', async () => {
    mocks.queryMapEquipmentRows.mockResolvedValueOnce({
      truncated: false,
      rows: [{
        id: 'eq-1', serialNumber: 'SN-10', productCode: 'CAM', productName: 'Câmera',
        inventoryStatus: 'INSTALADO', effectiveActivationStatus: 'ATIVO',
        consumerAccountId: 'cli-1', consumerName: 'Cliente Um', consumerCep: '01310100',
        assignedOrgId: 'int-1', integratorName: 'Integrador A', integratorCep: null,
        distributorOrgId: 'gest-1', distributorName: 'Gestor A', distributorCep: null,
        installationLocationId: null, installationLocationName: null,
        contractLat: null, contractLng: null, contractAccuracy: null,
        locationLat: null, locationLng: null, locationAccuracy: null,
      }],
    });
    mocks.queryMapFilterOrgs.mockResolvedValueOnce({
      distributors: [{ id: 'gest-1', name: 'Gestor A', managerId: null }],
      integrators: [{ id: 'int-1', name: 'Integrador A', managerId: 'gest-1' }],
    });
    mocks.resolveCepsWithCache.mockResolvedValueOnce({
      cepMap: new Map([['01310100', { latitude: -23.56, longitude: -46.65, city: 'São Paulo', state: 'SP' }]]),
      pendingGeocodeCount: 2,
    });

    const payload = await loadEquipmentMap(SUPORTE_SESSION, { locationKind: 'ALL' });

    expect(mocks.txExecuteMock).toHaveBeenCalledTimes(1);
    expect(mocks.resolveCepsWithCache).toHaveBeenCalledWith(['01310100']);
    expect(payload.plottedCount).toBe(1);
    expect(payload.pendingGeocodeCount).toBe(2);
    expect(payload.pins[0]).toMatchObject({ pinKey: 'CLIENT:cli-1', precision: 'CEP_ONLY' });
  });
});

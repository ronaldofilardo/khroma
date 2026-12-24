import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  queryRows: vi.fn(),
  queryOrgs: vi.fn(),
  resolveCeps: vi.fn(),
  groupPins: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: unknown) => Promise<unknown>) => callback({}),
  ),
}));
vi.mock('./equipment-map-repository', () => ({
  queryMapEquipmentRows: mocks.queryRows,
  queryMapFilterOrgs: mocks.queryOrgs,
}));
vi.mock('./cep-geocode-service', () => ({ resolveCepsWithCache: mocks.resolveCeps }));
vi.mock('../domain/equipment-map-grouping', () => ({ groupEquipmentsIntoMapPins: mocks.groupPins }));

import { loadEquipmentMap } from './equipment-map-read';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1',
  organizationId: 'org-1',
  email: 's@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

describe('loadEquipmentMap extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.queryOrgs.mockResolvedValue({ distributors: [], integrators: [] });
    mocks.resolveCeps.mockResolvedValue({ cepMap: new Map(), pendingGeocodeCount: 1 });
    mocks.groupPins.mockReturnValue({ pins: [], plottedCount: 0, unplottedCount: 0 });
  });

  it('coleta CEPs na ordem consumidor -> integrador -> distribuidor e ignora linhas com GPS', async () => {
    mocks.queryRows.mockResolvedValue({
      truncated: false,
      rows: [
        { contractLat: -23, contractLng: -46, consumerAccountId: 'c-1', consumerCep: '01001000' },
        { locationLat: -22, locationLng: -43, assignedOrgId: 'i-1', integratorCep: '20000000' },
        { consumerAccountId: 'c-2', consumerCep: '30000000' },
        { assignedOrgId: 'i-2', integratorCep: '40000000' },
        { distributorOrgId: 'd-1', distributorCep: '50000000' },
      ],
    });

    const res = await loadEquipmentMap(session);
    expect(mocks.resolveCeps).toHaveBeenCalledWith(['30000000', '40000000', '50000000']);
    expect(res.totalEquipments).toBe(5);
    expect(res.pendingGeocodeCount).toBe(1);
  });
});

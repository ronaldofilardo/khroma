import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({ listLocations: vi.fn(), getPolicy: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('./location-repository', () => ({ listAccountLocations: mocks.listLocations }));
vi.mock('./geolocation-policy-service', () => ({ getGeolocationPolicy: mocks.getPolicy }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: unknown) => Promise<unknown>) =>
      callback({ consumerAccount: { findFirst: vi.fn(async () => ({ organizationId: 'org-1' })) } }),
  ),
}));

import { getAccountLocationsPanel } from './location-panel-read';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 'i@khroma.local', role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

describe('getAccountLocationsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getPolicy.mockResolvedValue({ maxAccuracyMeters: 50 });
  });

  it('serializa locais com coordenadas/datas preenchidas e nulas', async () => {
    const expiresAt = new Date('2027-01-01T00:00:00.000Z');
    mocks.listLocations.mockResolvedValueOnce([
      {
        id: 'l-1', name: 'Sede', latitude: '-23.5', longitude: '-46.6',
        accuracyMeters: 10, radiusMeters: 100, addressSnapshot: 'Rua A', expiresAt,
        subdivisions: [{ id: 's-1', name: 'Bloco A', kind: 'BLOCO' }],
        points: [{ id: 'p-1', subdivisionId: 's-1', name: 'Entrada', isIndoor: true }],
      },
      {
        id: 'l-2', name: 'Filial', latitude: null, longitude: null,
        accuracyMeters: null, radiusMeters: 50, addressSnapshot: null, expiresAt: null,
        subdivisions: [], points: [],
      },
    ]);

    const res = await getAccountLocationsPanel(session, 'acc-1');
    expect(res.locations[0]).toMatchObject({ latitude: -23.5, longitude: -46.6, expiresAt: expiresAt.toISOString() });
    expect(res.locations[1]).toMatchObject({ latitude: null, longitude: null, expiresAt: null });
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import {
  createInstallationLocation,
  createInstallationPoint,
  createLocationSubdivision,
} from './location-structure-service';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    consumerAccount: { findFirst: vi.fn() },
    installationLocation: { findFirst: vi.fn(), create: vi.fn() },
    locationSubdivision: { findFirst: vi.fn(), create: vi.fn() },
    installationPoint: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./geolocation-policy-service', () => ({
  getGeolocationPolicy: vi.fn().mockResolvedValue({ defaultPointRadiusMeters: 50, maxPointRadiusMeters: 500 }),
}));

const INTEGRADOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'i@khroma.com', expiresAt: new Date(),
};

describe('location-structure-service', () => {
  it('createInstallationLocation valida escopo, payload, cliente e raio', async () => {
    await expect(createInstallationLocation({ ...INTEGRADOR, role: 'GESTOR', scope: 'GESTOR' }, {})).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(createInstallationLocation(INTEGRADOR, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    mockTx.consumerAccount.findFirst.mockResolvedValueOnce(null);
    await expect(createInstallationLocation(INTEGRADOR, { consumerAccountId: UUID_A, name: 'Matriz' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.consumerAccount.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    await expect(createInstallationLocation(INTEGRADOR, { consumerAccountId: UUID_A, name: 'Matriz', radiusMeters: 9999 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('createInstallationLocation cria local com e sem coordenadas', async () => {
    mockTx.consumerAccount.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    mockTx.installationLocation.create.mockResolvedValueOnce({ id: 'loc-1', name: 'Matriz' });
    expect((await createInstallationLocation(INTEGRADOR, { consumerAccountId: UUID_A, name: 'Matriz', latitude: -23.5, longitude: -46.6 })).id).toBe('loc-1');

    mockTx.consumerAccount.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    mockTx.installationLocation.create.mockResolvedValueOnce({ id: 'loc-2', name: 'Filial' });
    expect((await createInstallationLocation(INTEGRADOR, { consumerAccountId: UUID_A, name: 'Filial' })).id).toBe('loc-2');
  });

  it('createLocationSubdivision valida e cria subdivisão', async () => {
    await expect(createLocationSubdivision(INTEGRADOR, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    mockTx.installationLocation.findFirst.mockResolvedValueOnce(null);
    await expect(createLocationSubdivision(INTEGRADOR, { locationId: UUID_A, name: 'Andar 1', kind: 'ANDAR', sortOrder: 1 })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.installationLocation.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    mockTx.locationSubdivision.create.mockResolvedValueOnce({ id: 'sub-1', name: 'Andar 1', kind: 'ANDAR' });
    expect((await createLocationSubdivision(INTEGRADOR, { locationId: UUID_A, name: 'Andar 1', kind: 'ANDAR', sortOrder: 1 })).id).toBe('sub-1');
  });

  it('createInstallationPoint valida local/subdivisão e cria ponto', async () => {
    await expect(createInstallationPoint(INTEGRADOR, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    mockTx.installationLocation.findFirst.mockResolvedValueOnce(null);
    await expect(createInstallationPoint(INTEGRADOR, { locationId: UUID_A, name: 'Portaria', isIndoor: false })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.installationLocation.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    mockTx.locationSubdivision.findFirst.mockResolvedValueOnce(null);
    await expect(createInstallationPoint(INTEGRADOR, { locationId: UUID_A, subdivisionId: UUID_B, name: 'Portaria', isIndoor: false })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    mockTx.installationLocation.findFirst.mockResolvedValueOnce({ id: UUID_A, organizationId: 'o-1' });
    mockTx.locationSubdivision.findFirst.mockResolvedValueOnce({ id: UUID_B });
    mockTx.installationPoint.create.mockResolvedValueOnce({ id: 'pt-1' });
    expect((await createInstallationPoint(INTEGRADOR, { locationId: UUID_A, subdivisionId: UUID_B, name: 'Portaria', isIndoor: true })).id).toBe('pt-1');
  });
});

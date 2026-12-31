import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { getSupportGeolocationPolicy } from './geolocation-policy-read';
import { DEFAULT_GEOLOCATION_POLICY, getGeolocationPolicy, updateGeolocationPolicy } from './geolocation-policy-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    geolocationPolicyConfig: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
  executeSystemTransaction: vi.fn((cb: (tx: unknown) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('geolocation-policy-service e read', () => {
  it('retorna default quando tabela ausente ou vazia e registro quando existe', async () => {
    expect(await getGeolocationPolicy({} as unknown as TenantTransaction)).toEqual(DEFAULT_GEOLOCATION_POLICY);
    mockTx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce(null);
    expect(await getSupportGeolocationPolicy(SUPORTE)).toEqual(DEFAULT_GEOLOCATION_POLICY);

    mockTx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce({ ...DEFAULT_GEOLOCATION_POLICY, maxRegisterAccuracyMeters: 20 });
    expect((await getGeolocationPolicy(mockTx as unknown as TenantTransaction)).maxRegisterAccuracyMeters).toBe(20);
  });

  it('updateGeolocationPolicy valida papel, schema e regra raio padrão <= máximo', async () => {
    await expect(updateGeolocationPolicy({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' }, DEFAULT_GEOLOCATION_POLICY)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(updateGeolocationPolicy(SUPORTE, { maxRegisterAccuracyMeters: -1 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(updateGeolocationPolicy(SUPORTE, { ...DEFAULT_GEOLOCATION_POLICY, defaultPointRadiusMeters: 600, maxPointRadiusMeters: 500 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('updateGeolocationPolicy cria quando vazio e atualiza quando já existe', async () => {
    mockTx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce(null);
    mockTx.geolocationPolicyConfig.create.mockResolvedValueOnce({ id: 'pol-1', ...DEFAULT_GEOLOCATION_POLICY });
    expect((await updateGeolocationPolicy(SUPORTE, DEFAULT_GEOLOCATION_POLICY)).id).toBe('pol-1');

    mockTx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce({ id: 'pol-1', ...DEFAULT_GEOLOCATION_POLICY });
    mockTx.geolocationPolicyConfig.update.mockResolvedValueOnce({ id: 'pol-1', ...DEFAULT_GEOLOCATION_POLICY });
    expect((await updateGeolocationPolicy(SUPORTE, DEFAULT_GEOLOCATION_POLICY)).id).toBe('pol-1');
  });
});

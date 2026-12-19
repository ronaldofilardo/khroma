import { afterEach, describe, expect, it, vi } from 'vitest';

const repoMock = vi.hoisted(() => ({
  findCachedCepCoordinates: vi.fn(),
  upsertCepCoordinates: vi.fn(),
}));

vi.mock('./cep-geocode-repository', () => repoMock);

import { resolveCepsWithCache, type CepGeocodeProvider } from './cep-geocode-service';

afterEach(() => vi.clearAllMocks());

describe('resolveCepsWithCache', () => {
  it('reusa cache fresco sem chamar o provider externo', async () => {
    repoMock.findCachedCepCoordinates.mockResolvedValueOnce([{
      cep: '01310100', status: 'FOUND', latitude: -23.56, longitude: -46.65,
      city: 'São Paulo', state: 'SP', expiresAt: new Date(Date.now() + 60_000),
    }]);
    const provider: CepGeocodeProvider = { name: 'mock', resolveCep: vi.fn() };
    const resolved = await resolveCepsWithCache(['01310-100'], provider);

    expect(provider.resolveCep).not.toHaveBeenCalled();
    expect(repoMock.upsertCepCoordinates).not.toHaveBeenCalled();
    expect(resolved.pendingGeocodeCount).toBe(0);
    expect(resolved.cepMap.get('01310100')).toEqual({ latitude: -23.56, longitude: -46.65, city: 'São Paulo', state: 'SP' });
  });

  it('persiste FOUND e NOT_FOUND mas ignora TRANSIENT_ERROR sem gravar cache negativo', async () => {
    repoMock.findCachedCepCoordinates.mockResolvedValueOnce([]);
    const resolveCep = vi.fn()
      .mockResolvedValueOnce({ outcome: 'FOUND', latitude: -23.5, longitude: -46.6, city: 'SP', state: 'SP' })
      .mockResolvedValueOnce({ outcome: 'NOT_FOUND' })
      .mockResolvedValueOnce({ outcome: 'TRANSIENT_ERROR' });
    const provider: CepGeocodeProvider = { name: 'mock', resolveCep };

    const resolved = await resolveCepsWithCache(['01310100', '00000000', '20040002'], provider);

    expect(resolved.cepMap.size).toBe(1);
    expect(repoMock.upsertCepCoordinates).toHaveBeenCalledTimes(1);
    expect(repoMock.upsertCepCoordinates.mock.calls[0]?.[0]).toHaveLength(2);
  });

  it('limita resolução a 15 CEPs por requisição e reporta pendingGeocodeCount', async () => {
    repoMock.findCachedCepCoordinates.mockResolvedValueOnce([]);
    const resolveCep = vi.fn().mockResolvedValue({ outcome: 'NO_COORDS', city: 'Cidade', state: 'SP' });
    const provider: CepGeocodeProvider = { name: 'mock', resolveCep };
    const ceps = Array.from({ length: 18 }, (_, idx) => String(10000000 + idx));

    const resolved = await resolveCepsWithCache(ceps, provider);

    expect(resolveCep).toHaveBeenCalledTimes(15);
    expect(resolved.pendingGeocodeCount).toBe(3);
  });
});

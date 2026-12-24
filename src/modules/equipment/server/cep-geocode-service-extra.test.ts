import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findCached: vi.fn(),
  upsertCached: vi.fn(),
}));

vi.mock('./cep-geocode-repository', () => ({
  findCachedCepCoordinates: mocks.findCached,
  upsertCepCoordinates: mocks.upsertCached,
}));

import { brasilApiCepProvider, resolveCepsWithCache } from './cep-geocode-service';

describe('brasilApiCepProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('retorna NOT_FOUND para CEP inválido sem chamar fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await brasilApiCepProvider.resolveCep('123');
    expect(result).toEqual({ outcome: 'NOT_FOUND' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retorna NOT_FOUND para HTTP 404 e TRANSIENT_ERROR para HTTP 500', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ status: 404, ok: false }));
    expect(await brasilApiCepProvider.resolveCep('01001000')).toEqual({ outcome: 'NOT_FOUND' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ status: 500, ok: false }));
    expect(await brasilApiCepProvider.resolveCep('01001000')).toEqual({ outcome: 'TRANSIENT_ERROR' });
  });

  it('retorna TRANSIENT_ERROR para payload inválido ou erro de rede', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ state: 'SPX' }) }));
    expect(await brasilApiCepProvider.resolveCep('01001000')).toEqual({ outcome: 'TRANSIENT_ERROR' });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('timeout')));
    expect(await brasilApiCepProvider.resolveCep('01001000')).toEqual({ outcome: 'TRANSIENT_ERROR' });
  });

  it('retorna FOUND com coordenadas válidas e NO_COORDS quando coordenadas faltam ou são inválidas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          city: 'São Paulo',
          state: 'SP',
          location: { coordinates: { latitude: '-23.55', longitude: '-46.63' } },
        }),
      }),
    );
    expect(await brasilApiCepProvider.resolveCep('01001000')).toEqual({
      outcome: 'FOUND',
      latitude: -23.55,
      longitude: -46.63,
      city: 'São Paulo',
      state: 'SP',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          city: 'Campinas',
          state: 'SP',
          location: { coordinates: { latitude: '999', longitude: '' } },
        }),
      }),
    );
    expect(await brasilApiCepProvider.resolveCep('13000000')).toEqual({
      outcome: 'NO_COORDS',
      city: 'Campinas',
      state: 'SP',
    });
  });
});

describe('resolveCepsWithCache extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna vazio quando não há CEPs válidos', async () => {
    const res = await resolveCepsWithCache([null, undefined, 'abc']);
    expect(res.cepMap.size).toBe(0);
    expect(res.pendingGeocodeCount).toBe(0);
  });

  it('ignora TRANSIENT_ERROR e persiste NOT_FOUND/NO_COORDS/FOUND', async () => {
    mocks.findCached.mockResolvedValue([]);
    const provider = {
      name: 'stub',
      resolveCep: vi.fn()
        .mockResolvedValueOnce({ outcome: 'FOUND', latitude: -10, longitude: -50, city: 'Brasília', state: 'DF' })
        .mockResolvedValueOnce({ outcome: 'NO_COORDS', city: 'Recife', state: 'PE' })
        .mockResolvedValueOnce({ outcome: 'NOT_FOUND' })
        .mockResolvedValueOnce({ outcome: 'TRANSIENT_ERROR' }),
    };

    const res = await resolveCepsWithCache(['70000-000', '50000-000', '99999-999', '88888-888'], provider);
    expect(res.cepMap.size).toBe(1);
    expect(mocks.upsertCached).toHaveBeenCalledTimes(1);
    expect(mocks.upsertCached.mock.calls[0]?.[0]).toHaveLength(3);
  });
});

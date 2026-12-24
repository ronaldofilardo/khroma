import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  upsert: vi.fn(),
  transaction: vi.fn(async (ops: unknown[]) => ops),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    cepCoordinate: { findMany: mocks.findMany, upsert: mocks.upsert },
    $transaction: mocks.transaction,
  },
}));

import { findCachedCepCoordinates, upsertCepCoordinates } from './cep-geocode-repository';

describe('cep-geocode-repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna lista vazia sem consultar banco quando não há CEPs', async () => {
    expect(await findCachedCepCoordinates([])).toEqual([]);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('converte coordenadas numéricas e nulas ao buscar cache', async () => {
    const expiresAt = new Date('2027-01-01T00:00:00.000Z');
    mocks.findMany.mockResolvedValueOnce([
      { cep: '01001000 ', status: 'FOUND', latitude: '-23.55', longitude: '-46.63', city: 'SP', state: 'SP', expiresAt },
      { cep: '99999999', status: 'NOT_FOUND', latitude: null, longitude: null, city: null, state: null, expiresAt },
    ]);

    const res = await findCachedCepCoordinates(['01001000', '99999999']);
    expect(res[0]).toMatchObject({ cep: '01001000', latitude: -23.55, longitude: -46.63 });
    expect(res[1]).toMatchObject({ cep: '99999999', latitude: null, longitude: null });
  });

  it('omite transação quando lista de upsert é vazia e executa upsert em lote', async () => {
    await upsertCepCoordinates([]);
    expect(mocks.transaction).not.toHaveBeenCalled();

    await upsertCepCoordinates([
      {
        cep: '01001000', status: 'FOUND', latitude: -23.55, longitude: -46.63,
        city: 'SP', state: 'SP', provider: 'brasilapi', expiresAt: new Date(),
      },
    ]);
    expect(mocks.upsert).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
  });
});

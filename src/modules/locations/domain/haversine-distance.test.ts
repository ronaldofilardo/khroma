import { describe, expect, it } from 'vitest';
import { calculateDistanceMeters, findCloserLocation } from './haversine-distance';
import type { LocationAnchorView } from './location-types';

const ANCHOR_A: LocationAnchorView = {
  id: 'loc-a',
  name: 'Portaria Norte',
  latitude: -23.55052,
  longitude: -46.63331,
  radiusMeters: 50,
};

const ANCHOR_B: LocationAnchorView = {
  id: 'loc-b',
  name: 'Portaria Sul',
  latitude: -23.55252,
  longitude: -46.63331,
  radiusMeters: 50,
};

describe('haversine-distance', () => {
  it('retorna 0 quando origem e destino são idênticos', () => {
    const distance = calculateDistanceMeters(ANCHOR_A, ANCHOR_A);
    expect(distance).toBe(0);
  });

  it('calcula distância aproximada de ~222m para 0.002 grau de latitude', () => {
    const distance = calculateDistanceMeters(ANCHOR_A, ANCHOR_B);
    expect(distance).toBeGreaterThan(215);
    expect(distance).toBeLessThan(230);
  });

  it('retorna outro local quando a leitura estiver mais próxima dele', () => {
    const closer = findCloserLocation(
      { latitude: -23.5524, longitude: -46.63331 },
      'loc-a',
      [ANCHOR_A, ANCHOR_B],
    );
    expect(closer?.locationId).toBe('loc-b');
    expect(closer?.name).toBe('Portaria Sul');
  });

  it('retorna null quando o local-alvo já é o mais próximo', () => {
    const closer = findCloserLocation(
      { latitude: -23.5506, longitude: -46.63331 },
      'loc-a',
      [ANCHOR_A, ANCHOR_B],
    );
    expect(closer).toBeNull();
  });

  it('retorna null quando o local-alvo não existe na lista', () => {
    const closer = findCloserLocation(ANCHOR_A, 'loc-inexistente', [ANCHOR_A, ANCHOR_B]);
    expect(closer).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import {
  formatGeolocationError,
  INSECURE_CONTEXT_ERROR,
  selectBetterReading,
  shouldFallbackToCoarse,
  type GeolocationReading,
} from './use-geolocation-capture';

const READING_COARSE: GeolocationReading = {
  latitude: -23.5505,
  longitude: -46.6333,
  accuracyMeters: 42,
  capturedAt: '2026-12-19T12:00:00.000Z',
};

const READING_PRECISE: GeolocationReading = {
  latitude: -23.55052,
  longitude: -46.63331,
  accuracyMeters: 8,
  capturedAt: '2026-12-19T12:00:05.000Z',
};

describe('use-geolocation-capture helpers', () => {
  it('adota a primeira leitura quando não há leitura anterior', () => {
    expect(selectBetterReading(null, READING_COARSE)).toEqual(READING_COARSE);
  });

  it('substitui leitura atual quando candidata tem menor erro em metros', () => {
    expect(selectBetterReading(READING_COARSE, READING_PRECISE)).toEqual(READING_PRECISE);
  });

  it('mantém leitura atual quando candidata é menos precisa', () => {
    expect(selectBetterReading(READING_PRECISE, READING_COARSE)).toEqual(READING_PRECISE);
  });

  it.each([
    [1, 'Permissão de localização negada pelo dispositivo.'],
    [2, 'Posição indisponível. Tente em área aberta.'],
    [3, 'Tempo esgotado ao buscar sinal GPS.'],
    [99, 'Falha ao obter localização do dispositivo.'],
  ] as const)('traduz código de erro %i para mensagem pt-BR', (code, expected) => {
    expect(formatGeolocationError(code)).toBe(expected);
  });

  it.each([
    [1, false],
    [2, true],
    [3, true],
    [99, false],
  ] as const)('decide fallback coarse para código %i → %s', (code, expected) => {
    expect(shouldFallbackToCoarse(code)).toBe(expected);
  });

  it('expõe mensagem de contexto inseguro (HTTPS)', () => {
    expect(INSECURE_CONTEXT_ERROR).toBe('Geolocalização requer conexão segura (HTTPS).');
  });
});

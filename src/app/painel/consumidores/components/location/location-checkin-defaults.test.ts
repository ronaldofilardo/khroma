import { describe, expect, it } from 'vitest';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';
import {
  deriveDefaultLocationName,
  getInitialCheckinFields,
  hasAssetGps,
  listSuggestedLocationNames,
  matchExistingLocation,
  matchExistingPoint,
} from './location-checkin-defaults';

const ASSET_A = {
  id: 'asset-a',
  description: 'hall #1',
  locationSummary: null,
} as AssetDto;

const ASSET_B = {
  id: 'asset-b',
  description: 'hall #2',
  locationSummary: {
    locationId: 'loc-1', locationName: 'Matriz', subdivisionName: 'Torre A',
    pointId: 'pt-1', pointName: 'Portaria', isIndoor: false,
    latitude: -23.5, longitude: -46.6, accuracyMeters: 10,
    lastValidatedAt: null, proofMethod: 'QR_CODE',
  },
} as AssetDto;

const LOCATION_MATRIZ: InstallationLocationDto = {
  id: 'loc-1', name: 'Matriz', latitude: -23.5, longitude: -46.6,
  accuracyMeters: 10, radiusMeters: 50, addressSnapshot: null, expiresAt: null,
  subdivisions: [{ id: 'sub-1', name: 'Torre A', kind: 'TORRE' }],
  points: [{ id: 'pt-1', subdivisionId: 'sub-1', name: 'Portaria', isIndoor: false }],
};

describe('location-checkin-defaults', () => {
  it('usa o local salvo do ativo selecionado quando existir', () => {
    expect(deriveDefaultLocationName([ASSET_A, ASSET_B], ['asset-b'], [], 'Cliente X')).toBe('Matriz');
  });

  it('usa a descrição do ativo selecionado quando não há local cadastrado', () => {
    expect(deriveDefaultLocationName([ASSET_A], ['asset-a'], [], 'Cliente X')).toBe('hall #1');
  });

  it('usa o nome da conta quando há múltiplas descrições distintas sem local', () => {
    expect(deriveDefaultLocationName([ASSET_A, { ...ASSET_B, locationSummary: null }], ['asset-a', 'asset-b'], [], 'Cliente X')).toBe('Cliente X');
  });

  it('faz match case-insensitive para local e ponto existentes', () => {
    expect(matchExistingLocation([LOCATION_MATRIZ], '  matriz ')?.id).toBe('loc-1');
    expect(matchExistingPoint(LOCATION_MATRIZ, 'PORTARIA')?.id).toBe('pt-1');
  });

  it('lista sugestões deduplicadas para o datalist de local', () => {
    expect(listSuggestedLocationNames([ASSET_A], [LOCATION_MATRIZ], 'matriz')).toEqual(['Matriz', 'hall #1']);
  });

  it('pré-seleciona apenas quando há um único equipamento e sempre inicia em QR_CODE', () => {
    expect(getInitialCheckinFields([ASSET_A], [], 'Cliente X')).toMatchObject({ selectedId: 'asset-a', proofMethod: 'QR_CODE' });
    expect(getInitialCheckinFields([ASSET_A, ASSET_B], [], 'Cliente X')).toMatchObject({ selectedId: '', proofMethod: 'QR_CODE' });
  });

  it('detecta GPS registrado considerando resumo salvo e mapa local da sessão', () => {
    expect(hasAssetGps(ASSET_A)).toBe(false);
    expect(hasAssetGps(ASSET_A, { 'asset-a': true })).toBe(true);
    expect(hasAssetGps(ASSET_B)).toBe(true);
  });
});

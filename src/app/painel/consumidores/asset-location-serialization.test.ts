import { describe, expect, it } from 'vitest';
import { toAssetDto } from './asset-serialization';
import type { RawAsset } from './raw-panel-types';

const NOW = new Date('2026-12-19T12:00:00.000Z');

const BASE_RAW: RawAsset = {
  id: 'asset-1',
  productId: 'prod-1',
  description: 'Portaria Norte',
  serialNumber: 'CAM-001',
  status: 'LIGADO',
  activationStatus: 'AGUARDANDO_LOCALIZACAO',
  enabledAt: null,
  disabledAt: null,
  equipmentKit: null,
  product: {
    code: 'CAM01',
    name: 'Câmera IP',
    active: true,
    isHardware: true,
    hasComodato: true,
    licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null, amount: '50.00' }],
  },
};

describe('asset-serialization — localização', () => {
  it('preserva activationStatus AGUARDANDO_LOCALIZACAO sem mascarar para pagamento', () => {
    const dto = toAssetDto(BASE_RAW, NOW);
    expect(dto.activationStatus).toBe('AGUARDANDO_LOCALIZACAO');
    expect(dto.locationSummary).toBeNull();
  });

  it('serializa locationSummary com hierarquia Local › Subdivisão › Ponto', () => {
    const dto = toAssetDto(
      {
        ...BASE_RAW,
        lastLocationValidatedAt: NOW,
        locationProofMethod: 'QR_CODE',
        installationPoint: {
          id: 'pt-1',
          name: 'Portão Principal',
          isIndoor: false,
          subdivision: { name: 'Torre A' },
          location: { id: 'loc-1', name: 'Residência Alfa', latitude: -23.55052, longitude: -46.63331, accuracyMeters: 8 },
        },
      },
      NOW,
    );
    expect(dto.locationSummary).toEqual({
      locationId: 'loc-1',
      locationName: 'Residência Alfa',
      subdivisionName: 'Torre A',
      pointId: 'pt-1',
      pointName: 'Portão Principal',
      isIndoor: false,
      latitude: -23.55052,
      longitude: -46.63331,
      accuracyMeters: 8,
      lastValidatedAt: '2026-12-19T12:00:00.000Z',
      proofMethod: 'QR_CODE',
    });
  });
});

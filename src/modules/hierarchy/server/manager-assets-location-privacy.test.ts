import { describe, expect, it } from 'vitest';
import { mapContractRecordsToIntegratorAssets } from './manager-assets-mapper';

describe('manager-assets-mapper — privacidade de pontos internos', () => {
  it('expõe somente a camada Local e oculta subdivisão e ponto interno do GESTOR', () => {
    const mapped = mapContractRecordsToIntegratorAssets([
      {
        id: 'ci-1',
        description: 'Câmera Portaria',
        serialNumber: 'CAM-01',
        status: 'LIGADO',
        enabledAt: new Date('2026-12-19T12:00:00Z'),
        disabledAt: null,
        isThirdPartyHardware: false,
        thirdPartyName: null,
        thirdPartyManufacturer: null,
        latitude: { toString: () => '-23.55052' },
        longitude: { toString: () => '-46.63331' },
        accuracyMeters: 10,
        installedAt: new Date('2026-12-19T12:00:00Z'),
        addressSnapshot: 'Rua Alfa, 100',
        product: { code: 'CAM01', name: 'Câmera IP', isHardware: true },
        consumerAccount: { id: 'acc-1', name: 'Condomínio Alfa', kind: 'PJ' },
        childServices: [],
      },
    ]);

    const firstAsset = mapped[0];
    expect(firstAsset?.latitude).toBe(-23.55052);
    expect(firstAsset?.longitude).toBe(-46.63331);
    expect(firstAsset?.accuracyMeters).toBe(10);
    expect(firstAsset?.addressSnapshot).toBe('Rua Alfa, 100');
    expect(firstAsset).not.toHaveProperty('subdivisionName');
    expect(firstAsset).not.toHaveProperty('pointName');
    expect(firstAsset).not.toHaveProperty('installationPointId');
  });
});

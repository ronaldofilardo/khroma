import { describe, expect, it } from 'vitest';
import { mapContractRecordsToIntegratorAssets } from './manager-assets-mapper';

const now = new Date('2026-12-01T10:00:00.000Z');

describe('manager-assets-mapper', () => {
  it('mapeia ativo próprio com coordenadas e serviços filhos', () => {
    const [asset] = mapContractRecordsToIntegratorAssets([
      {
        id: 'item-1',
        description: 'Câmera Principal',
        serialNumber: 'SN-1',
        status: 'LIGADO',
        enabledAt: now,
        disabledAt: null,
        isThirdPartyHardware: false,
        thirdPartyName: null,
        thirdPartyManufacturer: null,
        latitude: { toString: () => '-23.5' },
        longitude: { toString: () => '-46.6' },
        accuracyMeters: 12,
        installedAt: now,
        addressSnapshot: 'Rua A, 10',
        product: { code: 'CAM-1', name: 'Cam Pro', isHardware: true },
        consumerAccount: { id: 'acc-1', name: 'Cliente A', kind: 'RESIDENCIA' },
        childServices: [
          {
            id: 'svc-1',
            description: 'Cloud',
            status: 'LIGADO',
            enabledAt: now,
            disabledAt: now,
            product: { code: 'SRV-1', name: 'Nuvem' },
          },
          {
            id: 'svc-2',
            description: 'Extra',
            status: 'DESLIGADO',
            enabledAt: null,
            disabledAt: null,
            product: null,
          },
        ],
      },
    ]);

    expect(asset).toMatchObject({
      isHardware: true,
      productCode: 'CAM-1',
      latitude: -23.5,
      longitude: -46.6,
      enabledAt: now.toISOString(),
      disabledAt: null,
    });
    expect(asset?.childServices[1]).toMatchObject({ productCode: 'TERCEIRO', productName: 'Serviço' });
  });

  it('mapeia hardware de terceiro sem datas ou coordenadas', () => {
    const [asset] = mapContractRecordsToIntegratorAssets([
      {
        id: 'item-2',
        description: 'DVR',
        serialNumber: null,
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: now,
        isThirdPartyHardware: true,
        thirdPartyName: 'DVR X',
        thirdPartyManufacturer: 'Intelbras',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        installedAt: null,
        addressSnapshot: null,
        product: null,
        consumerAccount: { id: 'acc-2', name: 'Cliente B', kind: 'EMPRESA' },
        childServices: [],
      },
    ]);

    expect(asset).toMatchObject({
      isHardware: true,
      productCode: 'TERCEIRO',
      latitude: null,
      longitude: null,
      installedAt: null,
    });
  });
});

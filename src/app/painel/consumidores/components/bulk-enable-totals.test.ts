import { describe, expect, it } from 'vitest';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { computeFirstBoletoPreview } from './bulk-enable-totals';

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'asset-1', productId: 'prod-1', isThirdPartyHardware: false, productCode: 'KMS-0205',
    productActive: true, parentItemId: null, parentIsActive: true, equipmentKitId: null,
    equipmentKitName: null, replacedByItemId: null, isSystemManaged: false, description: 'Câmera',
    serialNumber: 'SN-1', productLabel: 'KMS-0205 — Câmera', isHardware: true, hasComodato: true,
    status: 'DESLIGADO', activationStatus: 'DESATIVADO', currentPrice: 27,
    estimatedComodatoInstallment: 27, enabledAt: null, disabledAt: null,
    ...overrides,
  };
}

describe('computeFirstBoletoPreview', () => {
  it('soma servicos e 1a parcela de comodato sem duplicar hardware com multiplos servicos', () => {
    const hw = makeAsset({ id: 'hw-1', serialNumber: 'SN-10', estimatedComodatoInstallment: 50 });
    const svcA = makeAsset({ id: 'svc-a', isHardware: false, hasComodato: false, parentItemId: 'hw-1', currentPrice: 100, serialNumber: null });
    const svcB = makeAsset({ id: 'svc-b', isHardware: false, hasComodato: false, parentItemId: 'hw-1', currentPrice: 40, serialNumber: null });

    const preview = computeFirstBoletoPreview([svcA, svcB], [hw, svcA, svcB]);

    expect(preview.servicesTotal).toBe(140);
    expect(preview.comodatoHardwares).toHaveLength(1);
    expect(preview.comodatoTotal).toBe(50);
    expect(preview.estimatedTotal).toBe(190);
  });

  it('inclui hardwares do mesmo kit para servico compartilhado e ignora terceiros/sem S/N', () => {
    const kitHw = makeAsset({ id: 'hw-kit', equipmentKitId: 'kit-1', serialNumber: 'SN-20', estimatedComodatoInstallment: 35 });
    const noSerial = makeAsset({ id: 'hw-no-sn', equipmentKitId: 'kit-1', serialNumber: null, estimatedComodatoInstallment: 35 });
    const thirdParty = makeAsset({ id: 'hw-3p', equipmentKitId: 'kit-1', isThirdPartyHardware: true, hasComodato: false, serialNumber: 'OWN-1' });
    const sharedSvc = makeAsset({ id: 'svc-kit', isHardware: false, hasComodato: false, equipmentKitId: 'kit-1', currentPrice: 80, serialNumber: null });

    const preview = computeFirstBoletoPreview([sharedSvc], [kitHw, noSerial, thirdParty, sharedSvc]);

    expect(preview.comodatoHardwares).toHaveLength(1);
    expect(preview.comodatoHardwares[0]?.serialNumber).toBe('SN-20');
    expect(preview.estimatedTotal).toBe(115);
  });
});

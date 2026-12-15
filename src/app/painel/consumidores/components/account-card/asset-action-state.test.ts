import { describe, expect, it } from 'vitest';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { formatAssetPriceLabel } from './asset-action-state';

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'a1', productId: 'p1', isThirdPartyHardware: false, productCode: 'KMS-0205',
    productActive: true, parentItemId: null, parentIsActive: true, equipmentKitId: null,
    equipmentKitName: null, replacedByItemId: null, isSystemManaged: false, description: 'Ativo',
    serialNumber: 'SN-1', productLabel: 'KMS-0205 — Câmera', isHardware: true, hasComodato: true,
    status: 'DESLIGADO', activationStatus: 'DESATIVADO', currentPrice: 27, enabledAt: null, disabledAt: null,
    ...overrides,
  };
}

describe('formatAssetPriceLabel', () => {
  it('identifica Comodato para hardware com comodato', () => {
    expect(formatAssetPriceLabel(makeAsset({ isHardware: true, hasComodato: true, currentPrice: 27 }))).toContain('Comodato');
  });

  it('exibe preco mensal normal para servico e rotulo proprio para equipamento terceiro', () => {
    expect(formatAssetPriceLabel(makeAsset({ isHardware: false, hasComodato: false, currentPrice: 139 }))).not.toContain('Comodato');
    expect(formatAssetPriceLabel(makeAsset({ isHardware: true, isThirdPartyHardware: true, hasComodato: false, currentPrice: null }))).toBe(
      'Equipamento próprio (sem comodato)',
    );
  });
});

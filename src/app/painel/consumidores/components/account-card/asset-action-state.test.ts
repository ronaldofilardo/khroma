import { describe, expect, it } from 'vitest';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import {
  canRemoveAsset,
  canShowAssetToggle,
  formatAssetPriceLabel,
  isAwaitingHardwareSerial,
} from './asset-action-state';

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

describe('canShowAssetToggle e canRemoveAsset', () => {
  it('oculta Desativar Licenca e Remover enquanto o servico esta AGUARDANDO_PAGAMENTO', () => {
    const pendingSvc = makeAsset({ isHardware: false, hasComodato: false, status: 'LIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO' });
    expect(canShowAssetToggle(pendingSvc)).toBe(false);
    expect(canRemoveAsset(pendingSvc)).toBe(false);
  });

  it('oculta Desativar Licenca e Remover enquanto o servico esta AGUARDANDO_LOCALIZACAO', () => {
    const pendingLoc = makeAsset({ isHardware: false, hasComodato: false, status: 'LIGADO', activationStatus: 'AGUARDANDO_LOCALIZACAO' });
    expect(canShowAssetToggle(pendingLoc)).toBe(false);
    expect(canRemoveAsset(pendingLoc)).toBe(false);
  });

  it('exibe Desativar Licenca apenas quando a licenca esta ATIVO', () => {
    const activeSvc = makeAsset({ isHardware: false, hasComodato: false, status: 'LIGADO', activationStatus: 'ATIVO' });
    expect(canShowAssetToggle(activeSvc)).toBe(true);
    expect(canRemoveAsset(activeSvc)).toBe(false);
  });
});

describe('isAwaitingHardwareSerial', () => {
  it('inclui hardware homologado mesmo sem comodato e exclui terceiro', () => {
    const noComodato = makeAsset({ isHardware: true, hasComodato: false, isThirdPartyHardware: false, serialNumber: null });
    const thirdParty = makeAsset({ isHardware: true, hasComodato: false, isThirdPartyHardware: true, serialNumber: null });

    expect(isAwaitingHardwareSerial(noComodato, true)).toBe(true);
    expect(isAwaitingHardwareSerial(thirdParty, true)).toBe(false);
  });
});

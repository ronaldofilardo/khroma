import { describe, expect, it } from 'vitest';
import { assertAssetStatusToggleable } from './contract-item-status-guards';

const ACTIVE_PRODUCT = {
  id: 'prod-1',
  code: 'KMS-0107',
  name: 'Biometria Facial',
  isHardware: false,
  hasComodato: false,
  active: true,
  licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null, amount: '139.00' }],
};

describe('assertAssetStatusToggleable — bloqueio de desativacao antes da ativacao', () => {
  it('bloqueia desligar licenca em AGUARDANDO_PAGAMENTO', () => {
    expect(() =>
      assertAssetStatusToggleable(
        {
          isThirdPartyHardware: false,
          replacedByItemId: null,
          status: 'LIGADO',
          activationStatus: 'AGUARDANDO_PAGAMENTO',
          product: ACTIVE_PRODUCT,
        },
        'DESLIGADO',
      ),
    ).toThrow('aguarda pagamento/localização');
  });

  it('bloqueia desligar licenca em AGUARDANDO_LOCALIZACAO', () => {
    expect(() =>
      assertAssetStatusToggleable(
        {
          isThirdPartyHardware: false,
          replacedByItemId: null,
          status: 'LIGADO',
          activationStatus: 'AGUARDANDO_LOCALIZACAO',
          product: ACTIVE_PRODUCT,
        },
        'DESLIGADO',
      ),
    ).toThrow('aguarda pagamento/localização');
  });

  it('permite desligar licenca quando ja esta ATIVO', () => {
    expect(() =>
      assertAssetStatusToggleable(
        {
          isThirdPartyHardware: false,
          replacedByItemId: null,
          status: 'LIGADO',
          activationStatus: 'ATIVO',
          product: ACTIVE_PRODUCT,
        },
        'DESLIGADO',
      ),
    ).not.toThrow();
  });
});

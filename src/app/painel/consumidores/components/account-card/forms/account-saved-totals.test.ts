import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { EMPTY_COMPOSER_PREVIEW } from './composer-preview';
import { computeAccountSavedTotals, mergeAccountWithDraftPreview } from './account-saved-totals';

const crmProduct: ProductOptionDto = {
  id: 'crm-1', code: 'KMC-0101', name: 'Licença CRM',
  isHardware: false, hasComodato: false, currentPrice: 39, associatedServices: [],
};

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'a1', productId: 'hw-1', isThirdPartyHardware: false, productCode: 'CAM-1',
    productActive: true, parentItemId: null, parentIsActive: false, equipmentKitId: null,
    equipmentKitName: null, replacedByItemId: null, isSystemManaged: false, description: 'Câmera 1',
    serialNumber: null, productLabel: 'CAM-1 — Câmera', isHardware: true, hasComodato: true,
    status: 'DESLIGADO', activationStatus: 'DESATIVADO', currentPrice: 27, enabledAt: null, disabledAt: null,
    ...overrides,
  };
}

function makeAccount(items: AssetDto[]): AccountDto {
  return {
    id: 'acc-1', name: 'Condomínio', kindLabel: 'Condomínio', dueDay: 10,
    monthlyTotal: 0, contractedTotal: 0, enabledWithoutPrice: 0, items,
    activationChargeId: null, activationStep: null, canReportPayment: false,
    activationSplit: true, activationGroups: [],
  };
}

describe('account-saved-totals', () => {
  it('calcula totais de conta com itens DESLIGADO e sem S/N somando 1x CRM do catálogo', () => {
    const account = makeAccount([
      makeAsset({ id: 'hw-a', isHardware: true, currentPrice: 27 }),
      makeAsset({ id: 'srv-a', productId: 'srv-1', productCode: 'SRV-1', isHardware: false, parentItemId: 'hw-a', currentPrice: 139 }),
      makeAsset({ id: 'rma-old', isHardware: true, currentPrice: 99, replacedByItemId: 'hw-a' }),
      makeAsset({ id: 'third', productId: null, isThirdPartyHardware: true, hasComodato: false, isHardware: true, currentPrice: 500 }),
    ]);

    const saved = computeAccountSavedTotals(account, [crmProduct]);
    expect(saved).toEqual({
      hasSavedBillable: true,
      equipmentCount: 1,
      equipmentAmount: 27,
      serviceCount: 1,
      serviceAmount: 139,
      crmAmount: 39,
    });

    const merged = mergeAccountWithDraftPreview(saved, EMPTY_COMPOSER_PREVIEW, 39);
    expect(merged.dueNow).toBe(205);
    expect(merged.dueLabel).toBe('Total mensal previsto da conta');
  });

  it('soma conta salva + rascunho sem duplicar CRM e preserva margem sobre equipamentos salvos', () => {
    const account = makeAccount([makeAsset({ id: 'hw-a', isHardware: true, currentPrice: 27 })]);
    const saved = computeAccountSavedTotals(account, [crmProduct]);
    const draft = { ...EMPTY_COMPOSER_PREVIEW, servicesAmount: 100, crmAmount: 39, showIncludeProducts: false };

    const merged = mergeAccountWithDraftPreview(saved, draft, 39);
    expect(merged.dueNow).toBe(166);
    expect(merged.crmAmount).toBe(39);
    expect(merged.showIncludeProducts).toBe(true);
  });

  it('mantém R$ 0,00 sem CRM quando a conta está vazia e sem rascunho', () => {
    const saved = computeAccountSavedTotals(makeAccount([]), [crmProduct]);
    expect(saved).toEqual({
      hasSavedBillable: false, equipmentCount: 0, equipmentAmount: 0, serviceCount: 0, serviceAmount: 0, crmAmount: 0,
    });
    const merged = mergeAccountWithDraftPreview(saved, EMPTY_COMPOSER_PREVIEW, 39);
    expect(merged.dueNow).toBe(0);
    expect(merged.crmAmount).toBe(0);
  });

  it('recalcula itens salvos usando o preço projetado do catálogo para o prazo escolhido', () => {
    const account = makeAccount([makeAsset({ id: 'hw-a', productId: 'hw-1', isHardware: true, currentPrice: 27 })]);
    const hw36: ProductOptionDto = {
      id: 'hw-1', code: 'CAM-1', name: 'Câmera', isHardware: true, hasComodato: true, currentPrice: 22, associatedServices: [],
    };
    const saved = computeAccountSavedTotals(account, [crmProduct, hw36]);
    expect(saved.equipmentAmount).toBe(22);
  });
});

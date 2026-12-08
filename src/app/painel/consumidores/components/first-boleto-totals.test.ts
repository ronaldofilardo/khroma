import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import { computeFirstBoletoTotals } from './first-boleto-totals';

function buildAsset(overrides: Partial<AssetDto> = {}): AssetDto {
  return {
    id: 'asset-1',
    productId: 'prod-1',
    productCode: 'KMS-0107',
    productActive: true,
    parentItemId: null,
    parentIsActive: true,
    equipmentKitId: null,
    equipmentKitName: null,
    replacedByItemId: null,
    isSystemManaged: false,
    description: 'Serviço',
    serialNumber: null,
    productLabel: 'KMS-0107 — Biometria',
    isHardware: false,
    hasComodato: false,
    status: 'LIGADO',
    activationStatus: 'AGUARDANDO_PAGAMENTO',
    currentPrice: 100,
    enabledAt: null,
    disabledAt: null,
    ...overrides,
  };
}

function buildAccount(items: readonly AssetDto[]): AccountDto {
  return {
    id: 'acc-1',
    name: 'Condomínio Village',
    kindLabel: 'Condomínio',
    dueDay: 16,
    monthlyTotal: 0,
    contractedTotal: 0,
    enabledWithoutPrice: 0,
    items,
    activationChargeId: null,
    activationStep: null,
    canReportPayment: false,
    activationSplit: false,
    activationGroups: [],
    canGenerateBoleto: true,
  };
}

describe('computeFirstBoletoTotals', () => {
  it('inclui a licença CRM/App (KMS-0101) junto aos serviços em conta com equipamento Não Khroma', () => {
    const account = buildAccount([
      buildAsset({ id: 'crm', productCode: 'KMS-0101', isSystemManaged: true, currentPrice: 39 }),
      buildAsset({ id: 'host', productCode: 'EXT-LV', isHardware: true, hasComodato: false, currentPrice: null }),
      buildAsset({ id: 'srv-1', currentPrice: 139 }),
      buildAsset({ id: 'srv-2', currentPrice: 239 }),
      buildAsset({ id: 'srv-3', currentPrice: 9.9 }),
    ]);

    expect(computeFirstBoletoTotals(account)).toEqual({
      equipment: 0,
      services: 426.9,
      crm: 39,
      total: 426.9,
    });
  });

  it('retorna zeros quando somente a licença CRM está ligada sem uso elegível', () => {
    const account = buildAccount([
      buildAsset({ id: 'crm', productCode: 'KMS-0101', isSystemManaged: true, currentPrice: 39 }),
    ]);

    expect(computeFirstBoletoTotals(account)).toEqual({ equipment: 0, services: 0, crm: 0, total: 0 });
  });

  it('separa equipamento Khroma de serviços + CRM mantendo equipment + services === total', () => {
    const account = buildAccount([
      buildAsset({ id: 'crm', productCode: 'KMS-0101', isSystemManaged: true, currentPrice: 39 }),
      buildAsset({ id: 'hw', productCode: 'KME-0205', isHardware: true, hasComodato: true, currentPrice: 27 }),
      buildAsset({ id: 'srv', currentPrice: 139 }),
    ]);

    expect(computeFirstBoletoTotals(account)).toEqual({
      equipment: 27,
      services: 178,
      crm: 39,
      total: 205,
    });
  });
});

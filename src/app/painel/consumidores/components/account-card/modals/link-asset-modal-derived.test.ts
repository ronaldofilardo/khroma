import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { deriveLinkModalData } from './link-asset-modal-derived';

function buildAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'asset-1',
    productId: 'prod-1',
    productCode: 'KME-0202',
    productName: 'Totem Piso',
    productLabel: 'KME-0202 — Totem Piso',
    isHardware: true,
    hasComodato: true,
    isThirdPartyHardware: false,
    productActive: true,
    parentItemId: null,
    replacedByItemId: null,
    equipmentKitId: null,
    equipmentKitName: null,
    description: 'Totem',
    serialNumber: 'SN-1',
    status: 'LIGADO',
    activationStatus: 'ATIVO',
    currentPrice: 75,
    ...overrides,
  } as AssetDto;
}

function buildProduct(overrides: Partial<ProductOptionDto>): ProductOptionDto {
  return {
    id: 'prod-1',
    code: 'KME-0202',
    name: 'Totem Piso',
    isHardware: true,
    hasComodato: true,
    currentPrice: 75,
    associatedServices: [],
    ...overrides,
  } as ProductOptionDto;
}

describe('deriveLinkModalData', () => {
  it('filtra serviceEligibleParents para apenas câmeras e terceiros, preservando hasEligibleUse do Totem', () => {
    const products: ProductOptionDto[] = [
      buildProduct({ id: 'prod-totem', code: 'KME-0202', name: 'Totem', associatedServices: [] }),
      buildProduct({
        id: 'prod-cam',
        code: 'KME-0205',
        name: 'Camera IP 2MP',
        associatedServices: [{ id: 'srv-1', code: 'KMS-0104', name: 'Vigilância', currentPrice: 39 }],
      }),
    ];
    const account = {
      id: 'acc-1',
      items: [
        buildAsset({ id: 'eq-totem', productId: 'prod-totem', productCode: 'KME-0202', status: 'LIGADO' }),
        buildAsset({ id: 'eq-cam', productId: 'prod-cam', productCode: 'KME-0205', status: 'DESLIGADO' }),
        buildAsset({ id: 'eq-third', productId: null, isThirdPartyHardware: true, hasComodato: false }),
      ],
    } as unknown as AccountDto;

    const derived = deriveLinkModalData(account, products);

    expect(derived.parentEquipments.map((asset) => asset.id)).toEqual(['eq-totem', 'eq-cam', 'eq-third']);
    expect(derived.serviceEligibleParents.map((asset) => asset.id)).toEqual(['eq-cam', 'eq-third']);
    expect(derived.hasEligibleUse).toBe(true);
  });
});

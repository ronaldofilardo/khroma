import { describe, expect, it } from 'vitest';
import type { AssetDto } from './dto';
import { groupAssetsByProduct } from './group-assets-by-product';

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'asset-1',
    productId: 'prod-1',
    productCode: 'CAM-01',
    productActive: true,
    parentItemId: null,
    parentIsActive: true,
    equipmentKitId: null,
    equipmentKitName: null,
    replacedByItemId: null,
    isSystemManaged: false,
    description: 'Câmera IP #1',
    serialNumber: null,
    productLabel: 'CAM-01 — Câmera IP',
    isHardware: true,
    hasComodato: true,
    status: 'DESLIGADO',
    activationStatus: 'AGUARDANDO_PAGAMENTO',
    currentPrice: null,
    enabledAt: null,
    disabledAt: null,
    ...overrides,
  };
}

describe('groupAssetsByProduct', () => {
  it('retorna lista vazia quando não há ativos', () => {
    expect(groupAssetsByProduct([])).toEqual([]);
  });

  it('agrupa ativos do mesmo produto somando contagens com e sem S/N', () => {
    const groups = groupAssetsByProduct([
      makeAsset({ id: 'a1', productId: 'prod-cam', serialNumber: 'SN-1' }),
      makeAsset({ id: 'a2', productId: 'prod-cam', serialNumber: null }),
      makeAsset({ id: 'a3', productId: 'prod-tot', productLabel: 'TOT-01 — Totem', serialNumber: null }),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]?.totalCount).toBe(2);
    expect(groups[0]?.withSerialCount).toBe(1);
    expect(groups[0]?.withoutSerialCount).toBe(1);
    expect(groups[1]?.totalCount).toBe(1);
  });

  it('mantém ativos sem productId em grupos individuais', () => {
    const groups = groupAssetsByProduct([
      makeAsset({ id: 't1', productId: null, isThirdPartyHardware: true }),
      makeAsset({ id: 't2', productId: null, isThirdPartyHardware: true }),
    ]);

    expect(groups).toHaveLength(2);
  });

  it('conta ativos com remessa em aberto e deduplica pedidos legados multi-unidade', () => {
    const sharedReq = { id: 'req-1', requestCode: 'PED-2026-00010', status: 'PENDENTE' as const, createdAt: '2026-12-10T10:00:00Z' };
    const otherReq = { id: 'req-2', requestCode: 'PED-2026-00011', status: 'ENCAMINHADO_SUPORTE' as const, createdAt: '2026-12-10T10:05:00Z' };
    const groups = groupAssetsByProduct([
      makeAsset({ id: 'a1', productId: 'prod-tot', openRequest: sharedReq }),
      makeAsset({ id: 'a2', productId: 'prod-tot', openRequest: sharedReq }),
      makeAsset({ id: 'a3', productId: 'prod-tot', openRequest: otherReq }),
    ]);

    expect(groups[0]?.openRequestAssetCount).toBe(3);
    expect(groups[0]?.openRequests.map((req) => req.requestCode)).toEqual(['PED-2026-00010', 'PED-2026-00011']);
  });
});

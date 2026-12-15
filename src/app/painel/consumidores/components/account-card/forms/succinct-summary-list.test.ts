import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto } from '@/app/painel/consumidores/dto';
import {
  buildSavedNamesSummary,
  formatMergedDetail,
  formatSuccinctNames,
} from './succinct-summary-list';

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'a1', productId: 'p1', isThirdPartyHardware: false, productCode: 'KMS-0205',
    productActive: true, parentItemId: null, parentIsActive: true, equipmentKitId: null,
    equipmentKitName: null, replacedByItemId: null, isSystemManaged: false, description: 'Câmera',
    serialNumber: 'SN-1', productLabel: 'KMS-0205 — Camera IP 2MP', isHardware: true, hasComodato: true,
    status: 'DESLIGADO', activationStatus: 'DESATIVADO', currentPrice: 27, enabledAt: null, disabledAt: null,
    ...overrides,
  };
}

function makeAccount(entries: AssetDto[]): AccountDto {
  return {
    id: 'acc-1', name: 'Cliente A', kindLabel: 'Empresa', dueDay: 10,
    monthlyTotal: 0, contractedTotal: 0, enabledWithoutPrice: 0, items: entries,
    activationChargeId: null, activationStep: null, canReportPayment: false,
    activationSplit: true, activationGroups: [],
  };
}

describe('succinct-summary-list', () => {
  it('agrupa nomes removendo prefixo de codigo do produto', () => {
    const text = formatSuccinctNames([
      'KMS-0205 — Camera IP 2MP',
      'KMS-0205 — Camera IP 2MP',
      'KMS-0202 — Totem Piso',
    ]);
    expect(text).toBe('2× Camera IP 2MP · 1× Totem Piso');
  });

  it('resume equipamentos e servicos salvos ignorando CRM, terceiros e substituidos', () => {
    const account = makeAccount([
      makeAsset({ id: 'hw-1', isHardware: true, productLabel: 'KMS-0205 — Camera IP 2MP' }),
      makeAsset({ id: 'hw-old', isHardware: true, productLabel: 'KMS-0205 — Camera Antiga', replacedByItemId: 'hw-1' }),
      makeAsset({ id: 'hw-3p', isHardware: true, isThirdPartyHardware: true, productLabel: 'Proprio' }),
      makeAsset({ id: 'svc-1', isHardware: false, description: 'Biometria Facial', productCode: 'KMS-0107' }),
      makeAsset({ id: 'crm-1', isHardware: false, isSystemManaged: true, description: 'CRM', productCode: 'KMS-0101' }),
    ]);

    expect(buildSavedNamesSummary(account)).toEqual({
      equipmentSummary: '1× Camera IP 2MP',
      serviceSummary: '1× Biometria Facial',
    });
  });

  it('combina texto salvo com rascunho e aplica fallback quando vazio', () => {
    expect(formatMergedDetail('1× Camera', 1, 50, 'R$ 50,00', 'Vazio')).toBe('1× Camera · + rascunho (R$ 50,00)');
    expect(formatMergedDetail('', 0, 0, 'R$ 0,00', 'Nenhum')).toBe('Nenhum');
  });
});

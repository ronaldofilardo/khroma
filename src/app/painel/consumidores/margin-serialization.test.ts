import { describe, expect, it } from 'vitest';
import type { AccountDto, AssetDto } from './dto';
import { applyAccountMargins } from './margin-serialization';

function makeAsset(overrides: Partial<AssetDto>): AssetDto {
  return {
    id: 'asset-1',
    productId: 'prod-1',
    productCode: 'SRV-01',
    productActive: true,
    parentItemId: null,
    parentIsActive: true,
    equipmentKitId: null,
    equipmentKitName: null,
    replacedByItemId: null,
    isSystemManaged: false,
    description: 'Serviço',
    serialNumber: null,
    productLabel: 'SRV-01 — Serviço',
    isHardware: false,
    hasComodato: false,
    status: 'LIGADO',
    activationStatus: 'ATIVO',
    currentPrice: 100,
    enabledAt: null,
    disabledAt: null,
    ...overrides,
  };
}

function makeAccount(items: AssetDto[]): AccountDto {
  return {
    id: 'acc-1',
    name: 'Cliente Teste',
    kindLabel: 'Condomínio',
    dueDay: 10,
    monthlyTotal: 150,
    contractedTotal: 150,
    enabledWithoutPrice: 0,
    items,
    activationChargeId: null,
    activationStep: null,
    canReportPayment: false,
    activationSplit: true,
    activationGroups: [],
  };
}

describe('applyAccountMargins', () => {
  it('anexa margem por produto, ignora Licença CRM e calcula panorama do cliente', () => {
    const account = makeAccount([
      makeAsset({ id: 'a1', productId: 'srv-1', currentPrice: 100 }),
      makeAsset({ id: 'a2', productId: 'crm-1', isSystemManaged: true, currentPrice: 50 }),
    ]);

    const result = applyAccountMargins(account, [
      { productId: 'srv-1', marginPercent: '35.00', marginAmount: '35.00', finalClientAmount: '135.00' },
      { productId: 'crm-1', marginPercent: '99.00', marginAmount: '49.50', finalClientAmount: '99.50' },
    ]);

    expect(result.items[0]?.activeMargin).toEqual({ marginPercent: 35, marginAmount: 35, finalClientAmount: 135 });
    expect(result.items[1]?.activeMargin).toBeNull();
    expect(result.marginOverview).toEqual({
      hasActiveMargin: true,
      totalMarginAmount: 35,
      clientMonthlyTotal: 185,
    });
  });

  it('retorna hasActiveMargin=false quando não há margens ativas', () => {
    const result = applyAccountMargins(makeAccount([makeAsset({ id: 'a1' })]), []);
    expect(result.marginOverview).toEqual({
      hasActiveMargin: false,
      totalMarginAmount: 0,
      clientMonthlyTotal: 150,
    });
    expect(result.commercialTerms?.includeProductsInMargin).toBe(true);
  });

  it('inclui itens DESLIGADO na margem e ignora itens substituídos por RMA', () => {
    const account = makeAccount([
      makeAsset({ id: 'srv-off', productId: 'srv-1', currentPrice: 100, status: 'DESLIGADO' }),
      makeAsset({ id: 'srv-rma', productId: 'srv-1', currentPrice: 100, status: 'DESLIGADO', replacedByItemId: 'srv-off' }),
    ]);

    const result = applyAccountMargins(account, [
      { productId: 'srv-1', marginPercent: '30.00', marginAmount: '30.00', finalClientAmount: '130.00' },
    ]);

    expect(result.marginOverview).toEqual({
      hasActiveMargin: true,
      totalMarginAmount: 30,
      clientMonthlyTotal: 180,
    });
  });

  it('mantém isLocked=false com termos em rascunho (lockedAt=null) e trava com dueDayLockedAt', () => {
    const draft = applyAccountMargins(makeAccount([]), [], {
      marginPercent: '25.00', includeProductsInMargin: false, lockedAt: null,
    }, null);
    expect(draft.commercialTerms).toMatchObject({ isLocked: false, marginPercent: 25, includeProductsInMargin: false, hasSavedTerms: true });

    const lockedByDueDay = applyAccountMargins(makeAccount([]), [], null, new Date('2026-12-10T00:00:00Z'));
    expect(lockedByDueDay.commercialTerms?.isLocked).toBe(true);
  });

  it('trava isLocked=true quando já existe boleto de ativação mesmo sem lockedAt', () => {
    const withBoleto = { ...makeAccount([]), activationChargeId: 'chg-1' };
    const result = applyAccountMargins(withBoleto, [], {
      marginPercent: '25.00', includeProductsInMargin: true, lockedAt: null,
    }, null);
    expect(result.commercialTerms?.isLocked).toBe(true);
  });
});

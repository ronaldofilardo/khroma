import { describe, expect, it } from 'vitest';
import { toPanelDto } from './panel-serialization';
import type { RawPanel } from './raw-panel-types';

const NOW = new Date('2026-11-29T12:00:00.000Z');
const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CHARGE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const rawPanel: RawPanel = {
  accounts: [
    {
      id: ACCOUNT_ID,
      name: 'Conta Alpha',
      kind: 'RESIDENCIA',
      dueDay: 10,
      activationSplit: false,
      items: [
        {
          id: 'item-1',
          productId: 'prod-1',
          description: 'Totem',
          status: 'LIGADO',
          activationStatus: 'AGUARDANDO_PAGAMENTO',
          enabledAt: null,
          disabledAt: null,
          product: {
            code: 'HW-1',
            name: 'Totem',
            active: true,
            isHardware: true,
            licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null, amount: { toString: () => '150.00' } }],
          },
          equipmentKit: null,
        },
      ],
    },
  ],
  products: [
    {
      id: 'prod-1',
      code: 'HW-1',
      name: 'Totem',
      isHardware: true,
      licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null, amount: { toString: () => '150.00' } }],
    },
  ],
  charges: [
    {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      split: 'UNICO',
      confirmedBy: null,
      boletoSentAt: new Date('2026-11-20T10:00:00Z'),
      integratorReportedPaidAt: null,
      totalAmount: { toString: () => '152.00' },
      dueDate: new Date('2026-12-10T00:00:00Z'),
      boletoReference: 'BOL-999',
    },
  ],
};

describe('toPanelDto — redação financeira para FUNCIONARIO', () => {
  it('remove totais, preços e metadados de boleto quando canReadBilling é false', () => {
    const panel = toPanelDto(rawPanel, NOW, [], undefined, { canReadBilling: false });
    const account = panel.accounts[0]!;
    const firstItem = account.items[0]!;
    const firstGroup = account.activationGroups[0]!;
    const firstProduct = panel.products[0]!;

    expect(account.monthlyTotal).toBe(0);
    expect(account.contractedTotal).toBe(0);
    expect(account.canReportPayment).toBe(false);
    expect(firstItem.currentPrice).toBeNull();
    expect(firstGroup.step).toBe('BOLETO_ENVIADO');
    expect(firstGroup.totalAmount).toBeUndefined();
    expect(firstGroup.boletoReference).toBeUndefined();
    expect(firstProduct.currentPrice).toBeNull();
  });

  it('preserva totais, preços e metadados de boleto quando canReadBilling é true', () => {
    const panel = toPanelDto(rawPanel, NOW, [], undefined, { canReadBilling: true });
    const account = panel.accounts[0]!;
    const firstItem = account.items[0]!;
    const firstGroup = account.activationGroups[0]!;
    const firstProduct = panel.products[0]!;

    expect(account.contractedTotal).toBe(150);
    expect(firstItem.currentPrice).toBe(150);
    expect(firstGroup.totalAmount).toBe(152);
    expect(firstGroup.boletoReference).toBe('BOL-999');
    expect(firstProduct.currentPrice).toBe(150);
  });
});

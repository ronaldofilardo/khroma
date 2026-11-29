import { describe, expect, it } from 'vitest';
import { toPanelDto } from './panel-serialization';
import type { RawCharge, RawPanel } from './raw-panel-types';

const NOW = new Date('2026-11-29T12:00:00.000Z');
const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CHARGE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const HOJE = new Date('2026-11-20T10:00:00.000Z');

const rawAsset = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  productId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  description: 'Totem da portaria',
  status: 'LIGADO',
  activationStatus: 'AGUARDANDO_PAGAMENTO',
  enabledAt: null,
  disabledAt: null,
  product: { code: 'HW-1', name: 'Totem', active: true, isHardware: true, licensePrices: [] },
  equipmentCombo: null,
};

function buildPanel(charges: readonly RawCharge[]): RawPanel {
  return {
    accounts: [
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        kind: 'RESIDENCIA',
        dueDay: 10,
        items: [rawAsset],
      },
    ],
    products: [],
    charges,
  };
}

function openCharge(overrides: Partial<RawCharge>): RawCharge {
  return {
    id: CHARGE_ID,
    consumerAccountId: ACCOUNT_ID,
    status: 'EMITIDA',
    confirmedBy: null,
    boletoSentAt: null,
    integratorReportedPaidAt: null,
    ...overrides,
  };
}

function firstAccount(charges: readonly RawCharge[]) {
  const panel = toPanelDto(buildPanel(charges), NOW);
  return panel.accounts[0]!;
}

describe('toPanelDto — etapa da 1ª licença por conta', () => {
  it('conta sem cobrança fica sem etapa e sem relato de pagamento', () => {
    const account = firstAccount([]);

    expect(account.activationChargeId).toBeNull();
    expect(account.activationStep).toBeNull();
    expect(account.canReportPayment).toBe(false);
  });

  it('cobrança recém-solicitada aguarda o envio do boleto pelo SUPORTE', () => {
    const account = firstAccount([openCharge({})]);

    expect(account.activationChargeId).toBe(CHARGE_ID);
    expect(account.activationStep).toBe('SOLICITACAO');
    expect(account.canReportPayment).toBe(false);
  });

  it('boleto enviado libera o botão de informar pagamento para o integrador', () => {
    const account = firstAccount([openCharge({ boletoSentAt: HOJE })]);

    expect(account.activationStep).toBe('BOLETO_ENVIADO');
    expect(account.canReportPayment).toBe(true);
  });

  it('pagamento informado aguarda a ativação pelo SUPORTE', () => {
    const account = firstAccount([
      openCharge({ boletoSentAt: HOJE, integratorReportedPaidAt: HOJE }),
    ]);

    expect(account.activationStep).toBe('PAGO_INFORMADO');
    expect(account.canReportPayment).toBe(false);
  });

  it('cobrança confirmada pelo SUPORTE resolve em ATIVO e some o relato', () => {
    const account = firstAccount([
      openCharge({ status: 'PAGA', boletoSentAt: HOJE, confirmedBy: 'SUPORTE_MANUAL' }),
    ]);

    expect(account.activationStep).toBe('ATIVO');
    expect(account.canReportPayment).toBe(false);
  });

  it('cobrança cancelada não vira etapa da conta', () => {
    const account = firstAccount([openCharge({ status: 'CANCELADA' })]);

    expect(account.activationChargeId).toBeNull();
    expect(account.activationStep).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { toPanelDto } from './panel-serialization';
import type { RawCharge, RawPanel } from './raw-panel-types';

const NOW = new Date('2026-11-29T12:00:00.000Z');
const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const HOJE = new Date('2026-11-20T10:00:00.000Z');

function buildPanel(charges: readonly RawCharge[], activationSplit: boolean): RawPanel {
  return {
    accounts: [
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        kind: 'RESIDENCIA',
        dueDay: 10,
        activationSplit,
        items: [],
      },
    ],
    products: [],
    charges,
  };
}

function chargeEntry(overrides: Partial<RawCharge>): RawCharge {
  return {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    consumerAccountId: ACCOUNT_ID,
    status: 'EMITIDA',
    split: 'SERVICO',
    confirmedBy: null,
    boletoSentAt: null,
    integratorReportedPaidAt: null,
    ...overrides,
  };
}

describe('activation-serialization (modo único D10 e cobranças complementares)', () => {
  it('exibe etapa e botão Informar Pagamento para cobrança SERVICO quando activationSplit=false (F1)', () => {
    const panel = toPanelDto(
      buildPanel([chargeEntry({ id: 'sv-unico', split: 'SERVICO', boletoSentAt: HOJE })], false),
      NOW,
    );
    const account = panel.accounts[0]!;

    expect(account.activationChargeId).toBe('sv-unico');
    expect(account.activationStep).toBe('BOLETO_ENVIADO');
    expect(account.canReportPayment).toBe(true);
    expect(account.activationGroups).toHaveLength(1);
    expect(account.activationGroups[0]?.kind).toBe('SERVICO');
  });

  it('prioriza cobrança SERVICO complementar pendente sobre cobrança anterior confirmada (F2)', () => {
    const panel = toPanelDto(
      buildPanel(
        [
          chargeEntry({
            id: 'sv-old',
            status: 'PAGA',
            boletoSentAt: HOJE,
            integratorReportedPaidAt: HOJE,
            confirmedBy: 'SUPORTE_MANUAL',
          }),
          chargeEntry({
            id: 'sv-comp',
            status: 'EMITIDA',
            boletoSentAt: HOJE,
          }),
        ],
        true,
      ),
      NOW,
    );
    const account = panel.accounts[0]!;

    expect(account.activationChargeId).toBe('sv-comp');
    expect(account.activationStep).toBe('BOLETO_ENVIADO');
    expect(account.canReportPayment).toBe(true);
  });
});
